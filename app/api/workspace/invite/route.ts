import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getWorkspaceContext, isAdmin } from "@/lib/workspace";
import { z } from "zod";

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["member", "admin"]).default("member"),
});

export async function POST(req: Request) {
  const ctx = await getWorkspaceContext();
  if (!ctx || !isAdmin(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const supabase = createServiceRoleClient();

  // Check if already a member
  const { data: existing } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("workspace_id", ctx.workspaceId)
    .eq("email", parsed.data.email)
    .single();

  if (existing) {
    return NextResponse.json({ error: "User is already a member" }, { status: 400 });
  }

  const { data: invite, error } = await supabase
    .from("workspace_invites")
    .insert({
      workspace_id: ctx.workspaceId,
      email: parsed.data.email,
      role: parsed.data.role,
      invited_by: ctx.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // In production, send an email with the invite link
  // For now, just return the token
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invite/${invite.token}`;
  console.log(`Invite URL for ${parsed.data.email}: ${inviteUrl}`);

  return NextResponse.json({ invite, inviteUrl });
}
