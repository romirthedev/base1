import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/workspace";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(200),
  parent_id: z.string().uuid().nullable().optional(),
  icon: z.string().optional().default("📁"),
});

// GET /api/folders — list with hierarchy
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");

  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const wsId = workspaceId || ctx.workspaceId;
  const supabase = createServiceRoleClient();

  const { data: folders, error } = await supabase
    .from("folders")
    .select("id, name, icon, parent_id, position")
    .eq("workspace_id", wsId)
    .order("position", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Get top-level docs per folder
  const { data: docs } = await supabase
    .from("documents")
    .select("id, title, emoji, folder_id")
    .eq("workspace_id", wsId)
    .eq("is_deleted", false)
    .eq("status", "published")
    .not("folder_id", "is", null);

  // Build tree
  const docsByFolder = new Map<string, typeof docs>();
  for (const doc of docs || []) {
    if (!doc.folder_id) continue;
    const existing = docsByFolder.get(doc.folder_id) || [];
    docsByFolder.set(doc.folder_id, [...existing, doc]);
  }

  function buildTree(parentId: string | null): typeof folders {
    return (folders || [])
      .filter((f) => f.parent_id === parentId)
      .map((f) => ({
        ...f,
        children: buildTree(f.id),
        documents: docsByFolder.get(f.id) || [],
      }));
  }

  return NextResponse.json({ folders: buildTree(null) });
}

// POST /api/folders
export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const supabase = createServiceRoleClient();
  const { data: folder, error } = await supabase
    .from("folders")
    .insert({
      workspace_id: ctx.workspaceId,
      name: parsed.data.name,
      parent_id: parsed.data.parent_id || null,
      icon: parsed.data.icon,
      created_by: ctx.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ folder }, { status: 201 });
}
