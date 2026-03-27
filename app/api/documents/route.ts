import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";
import { extractPlainText, countWords, estimateReadingTime } from "@/lib/utils";
import { indexDocument } from "@/lib/ai/embeddings";
import { z } from "zod";
import type { Json } from "@/lib/supabase/types";

const createSchema = z.object({
  title: z.string().min(1).max(500).default("Untitled"),
  content: z.any().optional(),
  folder_id: z.string().uuid().nullable().optional(),
  emoji: z.string().optional().default("📄"),
  status: z.enum(["draft", "published"]).default("draft"),
});

// GET /api/documents — list documents
export async function GET(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get("folder_id");
  const status = searchParams.get("status");
  const limit = parseInt(searchParams.get("limit") || "50");
  const offset = parseInt(searchParams.get("offset") || "0");

  const supabase = createServiceRoleClient();
  let query = supabase
    .from("documents")
    .select("id, title, emoji, status, is_verified, folder_id, created_by, updated_at, word_count, reading_time_minutes, view_count")
    .eq("workspace_id", ctx.workspaceId)
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (folderId) query = query.eq("folder_id", folderId);
  if (status) query = query.eq("status", status);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ documents: data, count });
}

// POST /api/documents — create document
export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const { title, content, folder_id, emoji, status } = parsed.data;
  const contentJson = content as Json | undefined;
  const contentText = contentJson ? extractPlainText(contentJson as Record<string, unknown>) : "";
  const wordCount = countWords(contentText);

  const supabase = createServiceRoleClient();
  const { data: doc, error } = await supabase
    .from("documents")
    .insert({
      workspace_id: ctx.workspaceId,
      title,
      content: contentJson || null,
      content_text: contentText || null,
      folder_id: folder_id || null,
      emoji,
      status,
      created_by: ctx.userId,
      updated_by: ctx.userId,
      word_count: wordCount,
      reading_time_minutes: estimateReadingTime(wordCount),
    })
    .select()
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: error?.message || "Failed to create" }, { status: 500 });
  }

  // Index for AI search if published
  if (status === "published" && contentText) {
    indexDocument(doc.id, ctx.workspaceId, contentText).catch(console.error);
  }

  return NextResponse.json({ document: doc }, { status: 201 });
}
