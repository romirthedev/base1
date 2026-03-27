"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Save,
  Globe,
  FileText,
  Shield,
  ChevronDown,
  Loader2,
  Check,
} from "lucide-react";
import type { Json } from "@/lib/supabase/types";

export default function NewDocPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("📄");
  const [content, setContent] = useState<Json | null>(null);
  const [contentText, setContentText] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveTimeout = useRef<NodeJS.Timeout>();

  const handleContentUpdate = useCallback((json: Json, text: string) => {
    setContent(json);
    setContentText(text);
    setSaved(false);
  }, []);

  async function save(publish = false) {
    setSaving(true);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title || "Untitled",
          content,
          emoji,
          status: publish ? "published" : status,
        }),
      });

      if (!res.ok) throw new Error("Failed to save");

      const { document } = await res.json();
      setSaved(true);

      if (publish) {
        toast({ title: "Published!", description: "Your doc is now searchable." });
      }

      router.push(`/docs/${document.id}`);
    } catch {
      toast({ title: "Error", description: "Failed to save document", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8">
          {/* Document header */}
          <div className="mb-6">
            {/* Emoji picker (simplified) */}
            <button
              onClick={() => {
                const emojis = ["📄", "📝", "📋", "📌", "🔍", "💡", "🎯", "⚡", "🛠️", "📊"];
                const next = emojis[(emojis.indexOf(emoji) + 1) % emojis.length];
                setEmoji(next);
              }}
              className="text-4xl mb-4 hover:opacity-70 transition-opacity block"
              title="Click to change emoji"
            >
              {emoji}
            </button>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
              className="w-full text-3xl font-bold text-gray-900 placeholder:text-gray-300 border-none outline-none bg-transparent leading-tight"
              autoFocus
            />

            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-100">
              {/* Status badge */}
              <div className="flex items-center gap-1.5">
                {status === "draft" ? (
                  <Badge variant="secondary" className="gap-1">
                    <FileText className="w-3 h-3" /> Draft
                  </Badge>
                ) : (
                  <Badge variant="success" className="gap-1">
                    <Globe className="w-3 h-3" /> Published
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {saved && (
                  <span className="text-xs text-green-500 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => save(false)}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save draft
                </Button>

                <Button
                  size="sm"
                  onClick={() => save(true)}
                  disabled={saving}
                  className="gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Publish
                </Button>
              </div>
            </div>
          </div>

          {/* Editor */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <TiptapEditor
              onUpdate={handleContentUpdate}
              autofocus={false}
              placeholder="Write something, or type / for commands..."
            />
          </div>

          <p className="text-xs text-gray-400 mt-4 text-center">
            Tip: Type <kbd className="bg-gray-100 px-1.5 py-0.5 rounded font-mono">/</kbd> for formatting options
          </p>
        </div>
      </div>
    </div>
  );
}
