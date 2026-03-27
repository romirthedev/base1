import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { generateSlug } from "@/lib/utils";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(100),
});

export async function POST(req: Request) {
  const { userId, sessionClaims } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { name } = parsed.data;
  const supabase = createServiceRoleClient();

  // Check if user already has a workspace
  const { data: existing } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId)
    .single();

  if (existing) {
    return NextResponse.json({ error: "User already has a workspace" }, { status: 400 });
  }

  // Create workspace
  let slug = generateSlug(name);
  // Ensure slug uniqueness
  const { data: slugCheck } = await supabase
    .from("workspaces")
    .select("slug")
    .eq("slug", slug)
    .single();
  if (slugCheck) slug = `${slug}-${Date.now()}`;

  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .insert({ name, slug })
    .select()
    .single();

  if (wsError || !workspace) {
    return NextResponse.json({ error: "Failed to create workspace" }, { status: 500 });
  }

  // Add creator as owner
  const userEmail =
    (sessionClaims?.email as string) ||
    (sessionClaims?.primaryEmail as string) ||
    "";

  await supabase.from("workspace_members").insert({
    workspace_id: workspace.id,
    user_id: userId,
    email: userEmail,
    full_name:
      (sessionClaims?.fullName as string) || (sessionClaims?.name as string) || null,
    role: "owner",
  });

  return NextResponse.json({ workspace }, { status: 201 });
}
