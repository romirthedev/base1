import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";
import { fetchNotionPages, markdownToTiptapJson } from "@/lib/importers/notion";
import { indexDocument } from "@/lib/ai/embeddings";
import { countWords, estimateReadingTime } from "@/lib/utils";
import { z } from "zod";

const notionSchema = z.object({
  integrationToken: z.string().min(1),
  databaseId: z.string().optional(),
});

export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = notionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  // Create import job record
  const { data: job } = await supabase
    .from("import_jobs")
    .insert({
      workspace_id: ctx.workspaceId,
      source: "notion",
      status: "running",
      created_by: ctx.userId,
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  // Run import asynchronously — return job ID immediately
  importNotion(job!.id, ctx.workspaceId, ctx.userId, parsed.data).catch(async (err) => {
    await supabase
      .from("import_jobs")
      .update({
        status: "failed",
        error_message: err.message,
        completed_at: new Date().toISOString(),
      })
      .eq("id", job!.id);
  });

  return NextResponse.json({ jobId: job!.id, status: "running" }, { status: 202 });
}

async function importNotion(
  jobId: string,
  workspaceId: string,
  userId: string,
  opts: { integrationToken: string; databaseId?: string }
) {
  const supabase = createServiceRoleClient();

  try {
    const pages = await fetchNotionPages(opts.integrationToken, opts.databaseId);

    await supabase
      .from("import_jobs")
      .update({ total_docs: pages.length })
      .eq("id", jobId);

    let imported = 0;
    let failed = 0;

    for (const page of pages) {
      try {
        const contentJson = markdownToTiptapJson(page.content);
        const wordCount = countWords(page.content);

        const { data: doc } = await supabase
          .from("documents")
          .insert({
            workspace_id: workspaceId,
            title: page.title,
            content: contentJson,
            content_text: page.content,
            emoji: "📝",
            status: "published",
            created_by: userId,
            updated_by: userId,
            word_count: wordCount,
            reading_time_minutes: estimateReadingTime(wordCount),
          })
          .select("id")
          .single();

        if (doc) {
          await indexDocument(doc.id, workspaceId, page.content);
          imported++;
        }
      } catch {
        failed++;
      }

      await supabase
        .from("import_jobs")
        .update({ imported_docs: imported, failed_docs: failed })
        .eq("id", jobId);
    }

    await supabase
      .from("import_jobs")
      .update({
        status: "completed",
        imported_docs: imported,
        failed_docs: failed,
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  } catch (err) {
    await supabase
      .from("import_jobs")
      .update({
        status: "failed",
        error_message: err instanceof Error ? err.message : "Unknown error",
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  }
}
