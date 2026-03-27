import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext, isAdmin } from "@/lib/workspace";
import { z } from "zod";
import crypto from "crypto";

const createSchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z.array(z.enum(["read", "write"])).min(1).default(["read"]),
  expires_at: z.string().datetime().optional(),
});

export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx || !isAdmin(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  // Generate key: kb_<random 32 bytes hex>
  const rawKey = `kb_${crypto.randomBytes(32).toString("hex")}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.slice(0, 10);

  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("api_keys").insert({
    workspace_id: ctx.workspaceId,
    name: parsed.data.name,
    key_hash: keyHash,
    key_prefix: keyPrefix,
    scopes: parsed.data.scopes,
    expires_at: parsed.data.expires_at || null,
    created_by: ctx.userId,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Return the raw key ONCE — never stored in plaintext
  return NextResponse.json({ key: rawKey }, { status: 201 });
}
