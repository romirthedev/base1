import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { SettingsClient } from "./SettingsClient";

export default async function SettingsPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createServiceRoleClient();

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspaces(id, name, slug, plan, max_members, ai_queries_used, ai_queries_limit)")
    .eq("user_id", userId)
    .single();

  if (!membership) redirect("/onboarding");

  const workspace = membership.workspaces as {
    id: string;
    name: string;
    slug: string;
    plan: string;
    max_members: number;
    ai_queries_used: number;
    ai_queries_limit: number;
  } | null;

  if (!workspace) redirect("/onboarding");

  const { data: members } = await supabase
    .from("workspace_members")
    .select("id, user_id, email, full_name, avatar_url, role, created_at")
    .eq("workspace_id", membership.workspace_id)
    .order("created_at", { ascending: true });

  const { data: apiKeys } = await supabase
    .from("api_keys")
    .select("id, name, key_prefix, scopes, last_used_at, expires_at, created_at")
    .eq("workspace_id", membership.workspace_id)
    .order("created_at", { ascending: false });

  const { data: webhooks } = await supabase
    .from("webhooks")
    .select("id, url, events, is_active, last_triggered_at, failure_count")
    .eq("workspace_id", membership.workspace_id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Settings" />
      <SettingsClient
        workspace={workspace}
        members={members || []}
        apiKeys={apiKeys || []}
        webhooks={webhooks || []}
        currentUserId={userId}
        currentUserRole={membership.role}
      />
    </div>
  );
}
