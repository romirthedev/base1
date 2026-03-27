import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { formatRelativeDate, truncate } from "@/lib/utils";
import {
  BarChart3,
  Search,
  FileText,
  TrendingUp,
  AlertTriangle,
  Shield,
  ThumbsUp,
  ThumbsDown,
  Zap,
  Users,
  Eye,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default async function AnalyticsPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const supabase = createServiceRoleClient();

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", userId)
    .single();

  if (!membership) redirect("/onboarding");
  const workspaceId = membership.workspace_id;

  // === Analytics queries ===

  // Total search queries
  const { count: totalQueries } = await supabase
    .from("search_queries")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);

  // Queries with no results (content gaps)
  const { data: unansweredQueries } = await supabase
    .from("search_queries")
    .select("query, created_at")
    .eq("workspace_id", workspaceId)
    .eq("had_results", false)
    .order("created_at", { ascending: false })
    .limit(10);

  // Most popular queries (just recent ones for now)
  const { data: recentQueries } = await supabase
    .from("search_queries")
    .select("id, query, had_results, feedback, channel, created_at, response_time_ms")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(20);

  // Positive/negative feedback counts
  const { count: positiveCount } = await supabase
    .from("search_queries")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("feedback", 1);

  const { count: negativeCount } = await supabase
    .from("search_queries")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("feedback", -1);

  // Most viewed docs
  const { data: topDocs } = await supabase
    .from("documents")
    .select("id, title, emoji, view_count, is_verified, updated_at, reading_time_minutes")
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .order("view_count", { ascending: false })
    .limit(10);

  // Stale docs (not updated in 90 days, published)
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const { data: staleDocs } = await supabase
    .from("documents")
    .select("id, title, emoji, updated_at, is_verified")
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .eq("status", "published")
    .lt("updated_at", ninetyDaysAgo.toISOString())
    .order("updated_at", { ascending: true })
    .limit(10);

  // Member count
  const { count: memberCount } = await supabase
    .from("workspace_members")
    .select("*", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);

  // Doc counts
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

  const satisfactionRate =
    (positiveCount || 0) + (negativeCount || 0) > 0
      ? Math.round(
          ((positiveCount || 0) / ((positiveCount || 0) + (negativeCount || 0))) * 100
        )
      : null;

  const avgResponseTime =
    recentQueries && recentQueries.length > 0
      ? Math.round(
          recentQueries
            .filter((q) => q.response_time_ms)
            .reduce((sum, q) => sum + (q.response_time_ms || 0), 0) /
            recentQueries.filter((q) => q.response_time_ms).length
        )
      : null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Analytics" />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-500 text-sm mt-1">
              See how your team uses the knowledge base and where the gaps are.
            </p>
          </div>

          {/* Overview stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "AI queries",
                value: (totalQueries || 0).toLocaleString(),
                icon: Zap,
                color: "text-blue-600",
                bg: "bg-blue-50",
              },
              {
                label: "Team members",
                value: (memberCount || 0).toLocaleString(),
                icon: Users,
                color: "text-purple-600",
                bg: "bg-purple-50",
              },
              {
                label: "Total docs",
                value: (totalDocs || 0).toLocaleString(),
                icon: FileText,
                color: "text-green-600",
                bg: "bg-green-50",
              },
              {
                label: "Content gaps",
                value: (unansweredQueries?.length || 0).toLocaleString(),
                icon: AlertTriangle,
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
                <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-sm text-gray-500 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Secondary stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <ThumbsUp className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium text-gray-700">Satisfaction rate</span>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {satisfactionRate !== null ? `${satisfactionRate}%` : "—"}
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {positiveCount || 0} helpful · {negativeCount || 0} not helpful
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="w-4 h-4 text-blue-500" />
                <span className="text-sm font-medium text-gray-700">Avg response time</span>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {avgResponseTime ? `${(avgResponseTime / 1000).toFixed(1)}s` : "—"}
              </div>
              <div className="text-xs text-gray-400 mt-1">AI answer generation</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium text-gray-700">Verified docs</span>
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {verifiedDocs || 0}
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {totalDocs
                  ? `${Math.round(((verifiedDocs || 0) / totalDocs) * 100)}% of all docs`
                  : "—"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Content gaps */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                <h2 className="font-semibold text-gray-900 text-sm">Content gaps</h2>
                <span className="ml-auto text-xs text-gray-400">
                  Questions with no answers
                </span>
              </div>
              <div className="divide-y divide-gray-50">
                {(unansweredQueries || []).length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-gray-400 text-sm">No gaps found — great coverage!</p>
                  </div>
                ) : (
                  (unansweredQueries || []).map((q, i) => (
                    <div key={i} className="px-5 py-3">
                      <p className="text-sm text-gray-700 mb-0.5">{q.query}</p>
                      <p className="text-xs text-gray-400">{formatRelativeDate(q.created_at)}</p>
                    </div>
                  ))
                )}
              </div>
              {(unansweredQueries || []).length > 0 && (
                <div className="px-5 py-3 border-t border-gray-50">
                  <p className="text-xs text-orange-600">
                    💡 Create docs to answer these questions — they&apos;ll appear automatically in AI search.
                  </p>
                </div>
              )}
            </div>

            {/* Most viewed docs */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-500" />
                <h2 className="font-semibold text-gray-900 text-sm">Most viewed docs</h2>
              </div>
              <div className="divide-y divide-gray-50">
                {(topDocs || []).length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-gray-400 text-sm">No views yet</p>
                  </div>
                ) : (
                  (topDocs || []).map((doc) => (
                    <Link
                      key={doc.id}
                      href={`/docs/${doc.id}`}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-lg flex-shrink-0">{doc.emoji || "📄"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate flex items-center gap-1">
                          {doc.title}
                          {doc.is_verified && (
                            <Shield className="w-3 h-3 text-green-500 flex-shrink-0" />
                          )}
                        </p>
                        <p className="text-xs text-gray-400">
                          Updated {formatRelativeDate(doc.updated_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-400">
                        <Eye className="w-3 h-3" />
                        {doc.view_count}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Stale docs */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-500" />
                <h2 className="font-semibold text-gray-900 text-sm">Stale docs</h2>
                <span className="ml-auto text-xs text-gray-400">Not updated in 90+ days</span>
              </div>
              <div className="divide-y divide-gray-50">
                {(staleDocs || []).length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-gray-400 text-sm">All docs are up to date!</p>
                  </div>
                ) : (
                  (staleDocs || []).map((doc) => (
                    <Link
                      key={doc.id}
                      href={`/docs/${doc.id}`}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-lg flex-shrink-0">{doc.emoji || "📄"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{doc.title}</p>
                        <p className="text-xs text-orange-500">
                          Last updated {formatRelativeDate(doc.updated_at)}
                        </p>
                      </div>
                      {doc.is_verified && (
                        <Badge variant="warning" className="text-xs flex-shrink-0">
                          ⚠️ Verified
                        </Badge>
                      )}
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Recent queries */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
                <Search className="w-4 h-4 text-purple-500" />
                <h2 className="font-semibold text-gray-900 text-sm">Recent searches</h2>
              </div>
              <div className="divide-y divide-gray-50">
                {(recentQueries || []).length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-gray-400 text-sm">No searches yet</p>
                  </div>
                ) : (
                  (recentQueries || []).slice(0, 8).map((q) => (
                    <div key={q.id} className="flex items-center gap-3 px-5 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-700 truncate">{q.query}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-gray-400">
                            {formatRelativeDate(q.created_at)}
                          </span>
                          <span className={`text-xs ${q.had_results ? "text-green-500" : "text-red-400"}`}>
                            {q.had_results ? "answered" : "no answer"}
                          </span>
                          {q.channel !== "web" && (
                            <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                              {q.channel}
                            </span>
                          )}
                        </div>
                      </div>
                      {q.feedback === 1 && (
                        <ThumbsUp className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                      )}
                      {q.feedback === -1 && (
                        <ThumbsDown className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
