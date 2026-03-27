"use client";

import { useState, useRef } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Upload,
  FileText,
  Loader2,
  Check,
  AlertCircle,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";

type Tab = "upload" | "notion" | "gdocs";

export default function ImportPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("upload");
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState<
    { title: string; id: string; status: "success" | "error"; error?: string }[]
  >([]);

  // Notion state
  const [notionToken, setNotionToken] = useState("");
  const [notionDbId, setNotionDbId] = useState("");
  const [notionLoading, setNotionLoading] = useState(false);
  const [notionJobId, setNotionJobId] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadResults([]);

    try {
      const formData = new FormData();
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }

      const res = await fetch("/api/import/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      setUploadResults(data.results || []);

      const succeeded = data.results.filter((r: { status: string }) => r.status === "success").length;
      toast({
        title: `Imported ${succeeded} of ${data.results.length} files`,
        variant: succeeded > 0 ? "default" : "destructive",
      });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleNotionImport(e: React.FormEvent) {
    e.preventDefault();
    if (!notionToken.trim()) return;

    setNotionLoading(true);
    try {
      const res = await fetch("/api/import/notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          integrationToken: notionToken,
          databaseId: notionDbId || undefined,
        }),
      });

      if (!res.ok) throw new Error("Import failed");
      const data = await res.json();
      setNotionJobId(data.jobId);
      toast({
        title: "Notion import started",
        description: "We're importing your pages in the background. This may take a few minutes.",
      });
    } catch {
      toast({ title: "Failed to start import", variant: "destructive" });
    } finally {
      setNotionLoading(false);
    }
  }

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "upload", label: "File Upload", icon: "📁" },
    { id: "notion", label: "Notion", icon: "🔲" },
    { id: "gdocs", label: "Google Docs", icon: "📑" },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Import" />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-6 py-8">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-gray-900">Import content</h1>
            <p className="text-gray-500 text-sm mt-1">
              Bring your existing knowledge into KnowBase. Imported docs are fully indexed for AI search.
            </p>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl mb-6">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === t.id
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <span>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* File Upload */}
          {tab === "upload" && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center cursor-pointer hover:border-blue-300 hover:bg-blue-50/30 transition-all group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".md,.txt,.markdown,.html,.htm"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Upload className="w-10 h-10 text-gray-300 mx-auto mb-4 group-hover:text-blue-400 transition-colors" />
                <p className="text-gray-700 font-medium mb-1">
                  {uploading ? "Uploading..." : "Drop files here or click to browse"}
                </p>
                <p className="text-gray-400 text-sm">
                  Supports Markdown (.md), HTML, and plain text files
                </p>
              </div>

              {uploadResults.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <h3 className="font-medium text-gray-900 text-sm">Import results</h3>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {uploadResults.map((r, i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-3">
                        {r.status === "success" ? (
                          <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        )}
                        <span className="text-sm text-gray-900 flex-1 truncate">{r.title}</span>
                        {r.status === "success" && (
                          <Link
                            href={`/docs/${r.id}`}
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                          >
                            View <ChevronRight className="w-3 h-3" />
                          </Link>
                        )}
                        {r.error && (
                          <span className="text-xs text-red-500">{r.error}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Notion Import */}
          {tab === "notion" && (
            <div className="space-y-6">
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                <h3 className="font-medium text-orange-900 mb-2 flex items-center gap-2">
                  <span>🔲</span> Before you start
                </h3>
                <ol className="text-sm text-orange-800 space-y-1 list-decimal pl-4">
                  <li>Go to notion.so/my-integrations and create a new integration</li>
                  <li>Copy the integration token</li>
                  <li>In Notion, share the pages/database with your integration</li>
                  <li>Paste the token below</li>
                </ol>
                <Link
                  href="https://www.notion.so/my-integrations"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-orange-700 hover:underline mt-3"
                >
                  Open Notion integrations <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              {notionJobId ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Check className="w-6 h-6 text-green-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Import in progress</h3>
                  <p className="text-gray-500 text-sm mb-4">
                    Your Notion pages are being imported. Check back in a few minutes.
                  </p>
                  <Link href="/docs">
                    <Button variant="outline">View documents</Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleNotionImport} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Integration token <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      value={notionToken}
                      onChange={(e) => setNotionToken(e.target.value)}
                      placeholder="secret_..."
                      required
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Database ID <span className="text-gray-400">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={notionDbId}
                      onChange={(e) => setNotionDbId(e.target.value)}
                      placeholder="Leave empty to import all accessible pages"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <Button type="submit" disabled={notionLoading || !notionToken} className="w-full gap-2">
                    {notionLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>🔲</span>
                    )}
                    Import from Notion
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* Google Docs */}
          {tab === "gdocs" && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📑</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Google Docs import</h3>
              <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
                Export your Google Docs as HTML and upload them using the File Upload tab.
                Full Google Drive API integration coming soon.
              </p>
              <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600 text-left max-w-sm mx-auto">
                <p className="font-medium mb-2">How to export from Google Docs:</p>
                <ol className="list-decimal pl-4 space-y-1 text-gray-500">
                  <li>Open your doc in Google Docs</li>
                  <li>File → Download → Web Page (.html)</li>
                  <li>Upload the HTML file in the File Upload tab</li>
                </ol>
              </div>
              <button
                onClick={() => setTab("upload")}
                className="mt-4 text-sm text-blue-600 hover:underline"
              >
                Go to File Upload →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
