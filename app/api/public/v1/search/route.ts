import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getChatAnswer } from "@/lib/ai/chat";
import crypto from "crypto";
import { z } from "zod";

async function getApiKeyContext(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const key = authHeader.slice(7);
  const keyHash = crypto.createHash("sha256").update(key).digest("hex");

  const supabase = createServiceRoleClient();
  const { data: apiKey } = await supabase
    .from("api_keys")
    .select("workspace_id, scopes, expires_at")
    .eq("key_hash", keyHash)
    .single();

  if (!apiKey) return null;
  if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) return null;

  return { workspaceId: apiKey.workspace_id, scopes: apiKey.scopes as string[] };
}

const searchSchema = z.object({
  q: z.string().min(1).max(2000),
  mode: z.enum(["ai", "fulltext"]).default("ai"),
});

export async function GET(req: Request) {
  const ctx = await getApiKeyContext(req);
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const mode = searchParams.get("mode") || "ai";

  const parsed = searchSchema.safeParse({ q, mode });
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 });

  if (parsed.data.mode === "ai") {
    const result = await getChatAnswer(q, ctx.workspaceId, "api-user", "api");
    return NextResponse.json({
      data: {
        answer: result.answer,
        sources: result.sources,
        had_results: result.hadResults,
      },
    });
  } else {
    const supabase = createServiceRoleClient();
    const { data } = await supabase.rpc("search_documents_fts", {
      search_query: q,
      search_workspace_id: ctx.workspaceId,
      result_limit: 20,
    });
    return NextResponse.json({ data: data || [] });
  }
}
