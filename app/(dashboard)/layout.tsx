import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/Sidebar";
import { Toaster } from "@/components/ui/toaster";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  // Find user's workspace
  const supabase = createServiceRoleClient();
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, workspaces(id, name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .single();

  if (!membership) {
    redirect("/onboarding");
  }

  const workspace = membership.workspaces as { id: string; name: string } | null;
  if (!workspace) redirect("/onboarding");

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <Sidebar workspaceId={workspace.id} workspaceName={workspace.name} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
      <Toaster />
    </div>
  );
}
