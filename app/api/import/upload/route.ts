import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";
import { parseMarkdownFile, parseHtmlFile } from "@/lib/importers/markdown";
import { indexDocument } from "@/lib/ai/embeddings";
import { countWords, estimateReadingTime } from "@/lib/utils";
import type { Json } from "@/lib/supabase/types";

export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const files = formData.getAll("files") as File[];

  if (!files || files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 });
  }

  const supabase = createServiceRoleClient();
  const results: { title: string; id: string; status: "success" | "error"; error?: string }[] = [];

  for (const file of files) {
    try {
      const text = await file.text();
      let parsed: { title: string; content: Record<string, unknown>; contentText: string };

      if (file.name.match(/\.(html|htm)$/i)) {
        parsed = await parseHtmlFile(file.name, text);
      } else {
        parsed = parseMarkdownFile(file.name, text);
      }

      const wordCount = countWords(parsed.contentText);

      const { data: doc, error } = await supabase
        .from("documents")
        .insert({
          workspace_id: ctx.workspaceId,
          title: parsed.title,
          content: parsed.content as Json,
          content_text: parsed.contentText,
          emoji: "📄",
          status: "published",
          created_by: ctx.userId,
          updated_by: ctx.userId,
          word_count: wordCount,
          reading_time_minutes: estimateReadingTime(wordCount),
        })
        .select("id")
        .single();

      if (error || !doc) throw new Error(error?.message || "Insert failed");

      // Index async
      indexDocument(doc.id, ctx.workspaceId, parsed.contentText).catch(console.error);

      results.push({ title: parsed.title, id: doc.id, status: "success" });
    } catch (err) {
      results.push({
        title: file.name,
        id: "",
        status: "error",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return NextResponse.json({ results });
}
