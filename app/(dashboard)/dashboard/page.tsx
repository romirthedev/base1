import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { formatRelativeDate, truncate } from "@/lib/utils";
import {
  FileText,
  Star,
  Clock,
  TrendingUp,
  Zap,
  Plus,
  Shield,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createServiceRoleClient();

  // Get workspace
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspaces(id, name, plan, ai_queries_used, ai_queries_limit)")
    .eq("user_id", userId)
    .single();

  if (!membership) redirect("/onboarding");

  const workspace = membership.workspaces as {
    id: string;
    name: string;
    plan: string;
    ai_queries_used: number;
    ai_queries_limit: number;
  } | null;

  const workspaceId = membership.workspace_id;

  // Recent docs
  const { data: recentDocs } = await supabase
    .from("documents")
    .select("id, title, emoji, status, is_verified, updated_at, created_by, word_count")
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false })
    .limit(8);

  // Favorite docs for this user
  const { data: favorites } = await supabase
    .from("document_favorites")
    .select("document_id, documents(id, title, emoji, status, is_verified, updated_at)")
    .eq("user_id", userId)
    .eq("workspace_id", workspaceId)
    .limit(5);

  // Stats
  const { count: totalDocs } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false);

  const { count: verifiedDocs } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .eq("is_verified", true);

  const { count: totalQueries } = await supabase
    .from("search_queries")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);

  const { count: unansweredQueries } = await supabase
    .from("search_queries")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("had_results", false);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">
          {/* Welcome */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {workspace?.name} Knowledge Base
              </h1>
              <p className="text-gray-500 mt-1 text-sm">
                Your team&apos;s single source of truth.
              </p>
            </div>
            <Button asChild>
              <Link href="/docs/new" className="gap-2">
                <Plus className="w-4 h-4" />
                New doc
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "Total docs",
                value: totalDocs ?? 0,
                icon: FileText,
                color: "text-blue-600",
                bg: "bg-blue-50",
              },
              {
                label: "Verified docs",
                value: verifiedDocs ?? 0,
                icon: Shield,
                color: "text-green-600",
                bg: "bg-green-50",
              },
              {
                label: "AI queries",
                value: totalQueries ?? 0,
                icon: Zap,
                color: "text-purple-600",
                bg: "bg-purple-50",
              },
              {
                label: "Content gaps",
                value: unansweredQueries ?? 0,
                icon: TrendingUp,
                color: "text-orange-600",
                bg: "bg-orange-50",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm"
              >
                <div className={`w-8 h-8 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {stat.value.toLocaleString()}
                </div>
                <div className="text-sm text-gray-500 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* AI Search CTA */}
          <Link
            href="/search"
            className="block bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 mb-8 text-white hover:from-blue-700 hover:to-blue-800 transition-all shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-5 h-5 text-blue-200" />
                  <span className="font-semibold text-blue-100 text-sm">AI Search</span>
                </div>
                <p className="text-xl font-bold">Ask anything about your docs</p>
                <p className="text-blue-200 text-sm mt-1">
                  Get instant answers with citations — powered by Claude
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 rounded-lg">
                <span className="text-sm font-medium">Search</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent docs */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  Recent documents
                </h2>
                <Link
                  href="/docs"
                  className="text-sm text-blue-600 hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="space-y-2">
                {(recentDocs || []).length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <FileText className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm mb-3">No documents yet</p>
                    <Button asChild size="sm" variant="outline">
                      <Link href="/docs/new">Create your first doc</Link>
                    </Button>
                  </div>
                ) : (
                  (recentDocs || []).map((doc) => (
                    <Link
                      key={doc.id}
                      href={`/docs/${doc.id}`}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all group"
                    >
                      <span className="text-xl w-8 text-center flex-shrink-0">
                        {doc.emoji || "📄"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900 text-sm truncate">
                            {doc.title || "Untitled"}
                          </span>
                          {doc.is_verified && (
                            <Shield className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                          )}
                          {doc.status === "draft" && (
                            <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded flex-shrink-0">
                              Draft
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          Updated {formatRelativeDate(doc.updated_at)}
                          {doc.word_count > 0 && ` · ${doc.word_count} words`}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100" />
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Favorites sidebar */}
            <div>
              <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 text-gray-400" />
                Favorites
              </h2>
              {(favorites || []).length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <Star className="w-6 h-6 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-400 text-xs">
                    Star docs you use often
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {(favorites || []).map((fav) => {
                    const doc = fav.documents as {
                      id: string;
                      title: string;
                      emoji: string | null;
                    } | null;
                    if (!doc) return null;
                    return (
                      <Link
                        key={fav.document_id}
                        href={`/docs/${doc.id}`}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-700 hover:text-gray-900 transition-colors"
                      >
                        <span className="text-base">{doc.emoji || "📄"}</span>
                        <span className="truncate">{doc.title || "Untitled"}</span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Quick actions */}
              <div className="mt-6">
                <h2 className="font-semibold text-gray-900 mb-3 text-sm">Quick actions</h2>
                <div className="space-y-2">
                  <Link
                    href="/import"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-100 hover:border-gray-200 bg-white text-sm text-gray-600 hover:text-gray-900 transition-all shadow-sm"
                  >
                    <span>📥</span> Import from Notion
                  </Link>
                  <Link
                    href="/settings/members"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-100 hover:border-gray-200 bg-white text-sm text-gray-600 hover:text-gray-900 transition-all shadow-sm"
                  >
                    <span>👥</span> Invite teammates
                  </Link>
                  <Link
                    href="/settings/integrations"
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-100 hover:border-gray-200 bg-white text-sm text-gray-600 hover:text-gray-900 transition-all shadow-sm"
                  >
                    <span>🔗</span> Connect Slack
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
