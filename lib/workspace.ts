import { auth } from "@clerk/nextjs/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export interface WorkspaceContext {
  userId: string;
  workspaceId: string;
  role: string;
}

export async function getWorkspaceContext(): Promise<WorkspaceContext | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServiceRoleClient();
  const { data } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", userId)
    .single();

  if (!data) return null;

  return {
    userId,
    workspaceId: data.workspace_id,
    role: data.role,
  };
}

export function isAdmin(role: string): boolean {
  return role === "owner" || role === "admin";
}
