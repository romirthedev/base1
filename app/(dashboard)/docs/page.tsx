import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { formatRelativeDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  FileText,
  Shield,
  Globe,
  Search,
  Filter,
  ArrowRight,
} from "lucide-react";

export default async function DocsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; folder_id?: string }>;
}) {
  const { q, status, folder_id } = await searchParams;
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createServiceRoleClient();
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId)
    .single();

  if (!membership) redirect("/onboarding");

  const workspaceId = membership.workspace_id;

  let query = supabase
    .from("documents")
    .select("id, title, emoji, status, is_verified, folder_id, updated_at, word_count, reading_time_minutes, view_count, created_by")
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (status) query = query.eq("status", status);
  if (folder_id) query = query.eq("folder_id", folder_id);

  const { data: allDocs } = await query;

  // Client-side title filter (simple enough for now)
  const docs = (allDocs || []).filter((d) =>
    q ? d.title.toLowerCase().includes(q.toLowerCase()) : true
  );

  const { count: totalDocs } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false);

  const { count: publishedDocs } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .eq("status", "published");

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="All Documents" />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">
          {/* Top bar */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Documents</h1>
              <p className="text-sm text-gray-500">
                {totalDocs} total · {publishedDocs} published
              </p>
            </div>
            <Button asChild>
              <Link href="/docs/new" className="gap-2">
                <Plus className="w-4 h-4" />
                New document
              </Link>
            </Button>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3 mb-6">
            <form className="flex-1 max-w-sm">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  name="q"
                  defaultValue={q}
                  placeholder="Search by title..."
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </form>

            <div className="flex items-center gap-2">
              {(["", "draft", "published"] as const).map((s) => (
                <Link
                  key={s}
                  href={s ? `/docs?status=${s}` : "/docs"}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    (status || "") === s
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-500 hover:bg-gray-50"
                  }`}
                >
                  {s === "" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
                </Link>
              ))}
            </div>
          </div>

          {/* Doc list */}
          {docs.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-4">
                {q ? `No documents matching "${q}"` : "No documents yet"}
              </p>
              <Button asChild>
                <Link href="/docs/new" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Create your first doc
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-1">
              {docs.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/docs/${doc.id}`}
                  className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all group"
                >
                  <span className="text-xl w-8 text-center flex-shrink-0">
                    {doc.emoji || "📄"}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-medium text-gray-900 text-sm truncate">
                        {doc.title || "Untitled"}
                      </span>
                      {doc.is_verified && (
                        <Shield className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-400">
                      <span>Updated {formatRelativeDate(doc.updated_at)}</span>
                      {doc.word_count > 0 && <span>{doc.word_count.toLocaleString()} words</span>}
                      {doc.reading_time_minutes > 0 && (
                        <span>{doc.reading_time_minutes} min read</span>
                      )}
                      <span>{doc.view_count} views</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {doc.status === "published" ? (
                      <Badge variant="success" className="gap-1">
                        <Globe className="w-3 h-3" /> Published
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Draft</Badge>
                    )}
                    <ArrowRight className="w-4 h-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
