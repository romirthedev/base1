import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext, isAdmin } from "@/lib/workspace";
import { indexDocument } from "@/lib/ai/embeddings";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createServiceRoleClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("id, content_text, status, workspace_id")
    .eq("id", id)
    .eq("workspace_id", ctx.workspaceId)
    .single();

  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (doc.status !== "published") {
    return NextResponse.json({ error: "Only published docs can be indexed" }, { status: 400 });
  }

  await indexDocument(doc.id, ctx.workspaceId, doc.content_text || "");

  return NextResponse.json({ success: true });
}
