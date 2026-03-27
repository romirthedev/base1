/**
 * Public REST API — /api/public/v1/documents
 * Authenticated via API key (Bearer token in Authorization header).
 */

import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { extractPlainText, countWords, estimateReadingTime } from "@/lib/utils";
import { indexDocument } from "@/lib/ai/embeddings";
import { z } from "zod";
import crypto from "crypto";
import type { Json } from "@/lib/supabase/types";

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

  // Update last used
  supabase.from("api_keys").update({ last_used_at: new Date().toISOString() })
    .eq("key_hash", keyHash);

  return { workspaceId: apiKey.workspace_id, scopes: apiKey.scopes as string[] };
}

const createSchema = z.object({
  title: z.string().min(1).max(500),
  content_text: z.string().optional(),
  emoji: z.string().optional().default("📄"),
  status: z.enum(["draft", "published"]).default("published"),
  folder_id: z.string().uuid().nullable().optional(),
});

// GET /api/public/v1/documents
export async function GET(req: Request) {
  const ctx = await getApiKeyContext(req);
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const status = searchParams.get("status");
  const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
  const offset = parseInt(searchParams.get("offset") || "0");

  const supabase = createServiceRoleClient();
  let query = supabase
    .from("documents")
    .select("id, title, emoji, status, is_verified, folder_id, updated_at, word_count, created_at")
    .eq("workspace_id", ctx.workspaceId)
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${q}%`);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    data,
    meta: { count, limit, offset },
  });
}

// POST /api/public/v1/documents
export async function POST(req: Request) {
  const ctx = await getApiKeyContext(req);
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ctx.scopes.includes("write")) {
    return NextResponse.json({ error: "Write scope required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const { title, content_text, emoji, status, folder_id } = parsed.data;
  const wordCount = countWords(content_text || "");

  const supabase = createServiceRoleClient();
  const { data: doc, error } = await supabase
    .from("documents")
    .insert({
      workspace_id: ctx.workspaceId,
      title,
      content_text: content_text || null,
      emoji,
      status,
      folder_id: folder_id || null,
      created_by: "api",
      updated_by: "api",
      word_count: wordCount,
      reading_time_minutes: estimateReadingTime(wordCount),
    })
    .select("id, title, emoji, status, created_at")
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: error?.message || "Failed to create" }, { status: 500 });
  }

  if (status === "published" && content_text) {
    indexDocument(doc.id, ctx.workspaceId, content_text).catch(console.error);
  }

  // Trigger webhooks
  triggerWebhooks(ctx.workspaceId, "document.created", { document: doc }).catch(console.error);

  return NextResponse.json({ data: doc }, { status: 201 });
}

async function triggerWebhooks(
  workspaceId: string,
  event: string,
  payload: Record<string, unknown>
) {
  const supabase = createServiceRoleClient();
  const { data: webhooks } = await supabase
    .from("webhooks")
    .select("id, url, secret, events")
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .contains("events", [event]);

  for (const webhook of webhooks || []) {
    try {
      const body = JSON.stringify({
        event,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        ...payload,
      });

      const signature = crypto
        .createHmac("sha256", webhook.secret)
        .update(body)
        .digest("hex");

      await fetch(webhook.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-KnowBase-Signature": `sha256=${signature}`,
          "X-KnowBase-Event": event,
        },
        body,
      });

      await supabase
        .from("webhooks")
        .update({ last_triggered_at: new Date().toISOString(), failure_count: 0 })
        .eq("id", webhook.id);
    } catch {
      await supabase
        .from("webhooks")
        .update({ failure_count: (webhook as { failure_count?: number }).failure_count ?? 0 + 1 })
        .eq("id", webhook.id);
    }
  }
}
