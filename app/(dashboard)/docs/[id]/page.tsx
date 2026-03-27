import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { DocViewClient } from "./DocViewClient";

export default async function DocPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createServiceRoleClient();

  // Get workspace
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", userId)
    .single();

  if (!membership) redirect("/onboarding");

  // Get document
  const { data: doc } = await supabase
    .from("documents")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", membership.workspace_id)
    .eq("is_deleted", false)
    .single();

  if (!doc) notFound();

  // Get author info
  const { data: author } = await supabase
    .from("workspace_members")
    .select("full_name, email, avatar_url")
    .eq("workspace_id", membership.workspace_id)
    .eq("user_id", doc.created_by)
    .single();

  // Record view (fire and forget)
  supabase.from("document_views").insert({
    document_id: id,
    workspace_id: membership.workspace_id,
    user_id: userId,
  });
  supabase.from("documents").update({ view_count: doc.view_count + 1 }).eq("id", id);

  // Check if favorited
  const { data: fav } = await supabase
    .from("document_favorites")
    .select("id")
    .eq("document_id", id)
    .eq("user_id", userId)
    .single();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header />
      <DocViewClient
        doc={doc}
        author={author}
        isFavorited={!!fav}
        canEdit={membership.role !== "viewer"}
        isAdmin={membership.role === "owner" || membership.role === "admin"}
        userId={userId}
      />
    </div>
  );
}
