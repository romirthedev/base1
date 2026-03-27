import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext, isAdmin } from "@/lib/workspace";
import { z } from "zod";

const createSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1).default([
    "document.created",
    "document.updated",
    "document.deleted",
  ]),
});

export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx || !isAdmin(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const supabase = createServiceRoleClient();
  const { data: webhook, error } = await supabase
    .from("webhooks")
    .insert({
      workspace_id: ctx.workspaceId,
      url: parsed.data.url,
      events: parsed.data.events,
      created_by: ctx.userId,
    })
    .select("id, url, events, secret")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ webhook }, { status: 201 });
}
