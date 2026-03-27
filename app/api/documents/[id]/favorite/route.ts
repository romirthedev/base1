import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createServiceRoleClient();
  await supabase.from("document_favorites").upsert({
    document_id: id,
    user_id: ctx.userId,
    workspace_id: ctx.workspaceId,
  }, { onConflict: "document_id,user_id" });

  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createServiceRoleClient();
  await supabase
    .from("document_favorites")
    .delete()
    .eq("document_id", id)
    .eq("user_id", ctx.userId);

  return NextResponse.json({ success: true });
}
