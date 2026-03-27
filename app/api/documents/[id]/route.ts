import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";
import { extractPlainText, countWords, estimateReadingTime } from "@/lib/utils";
import { indexDocument, deleteDocumentIndex } from "@/lib/ai/embeddings";
import { z } from "zod";
import type { Json } from "@/lib/supabase/types";

const updateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.any().optional(),
  folder_id: z.string().uuid().nullable().optional(),
  emoji: z.string().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  is_verified: z.boolean().optional(),
  access: z.enum(["workspace", "restricted", "public"]).optional(),
}).partial();

// GET /api/documents/[id]
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createServiceRoleClient();
  const { data: doc, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", ctx.workspaceId)
    .eq("is_deleted", false)
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // Record view
  supabase.from("document_views").insert({
    document_id: id,
    workspace_id: ctx.workspaceId,
    user_id: ctx.userId,
  }).then(() => {
    supabase.from("documents").update({ view_count: doc.view_count + 1 }).eq("id", id);
  });

  return NextResponse.json({ document: doc });
}

// PATCH /api/documents/[id]
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  // Verify ownership
  const { data: existing } = await supabase
    .from("documents")
    .select("id, status, content_text, is_verified")
    .eq("id", id)
    .eq("workspace_id", ctx.workspaceId)
    .eq("is_deleted", false)
    .single();

  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updates: Record<string, unknown> = { updated_by: ctx.userId };

  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.folder_id !== undefined) updates.folder_id = parsed.data.folder_id;
  if (parsed.data.emoji !== undefined) updates.emoji = parsed.data.emoji;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.access !== undefined) updates.access = parsed.data.access;

  if (parsed.data.is_verified !== undefined) {
    updates.is_verified = parsed.data.is_verified;
    if (parsed.data.is_verified) {
      updates.verified_by = ctx.userId;
      updates.verified_at = new Date().toISOString();
    } else {
      updates.verified_by = null;
      updates.verified_at = null;
    }
  }

  if (parsed.data.content !== undefined) {
    const contentJson = parsed.data.content as Json;
    const contentText = extractPlainText(contentJson as Record<string, unknown>);
    const wordCount = countWords(contentText);
    updates.content = contentJson;
    updates.content_text = contentText;
    updates.word_count = wordCount;
    updates.reading_time_minutes = estimateReadingTime(wordCount);
  }

  const { data: doc, error } = await supabase
    .from("documents")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Re-index if published
  const newStatus = parsed.data.status || existing.status;
  const newText = (updates.content_text as string) || existing.content_text || "";

  if (newStatus === "published") {
    indexDocument(id, ctx.workspaceId, newText).catch(console.error);
  } else if (newStatus === "archived" || newStatus === "draft") {
    deleteDocumentIndex(id).catch(console.error);
  }

  return NextResponse.json({ document: doc });
}

// DELETE /api/documents/[id] — soft delete
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createServiceRoleClient();
  const { error } = await supabase
    .from("documents")
    .update({ is_deleted: true, deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("workspace_id", ctx.workspaceId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Remove from search index
  deleteDocumentIndex(id).catch(console.error);

  return NextResponse.json({ success: true });
}
