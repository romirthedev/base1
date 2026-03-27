"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeDate, formatDate } from "@/lib/utils";
import type { Document } from "@/lib/supabase/types";
import type { Json } from "@/lib/supabase/types";
import {
  Edit2,
  Star,
  StarOff,
  Shield,
  Globe,
  FileText,
  Clock,
  Eye,
  Save,
  X,
  Trash2,
  Loader2,
  Check,
  ArrowLeft,
} from "lucide-react";

interface DocViewClientProps {
  doc: Document;
  author: { full_name: string | null; email: string; avatar_url: string | null } | null;
  isFavorited: boolean;
  canEdit: boolean;
  isAdmin: boolean;
  userId: string;
}

export function DocViewClient({
  doc: initialDoc,
  author,
  isFavorited: initialFavorited,
  canEdit,
  isAdmin,
  userId,
}: DocViewClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [doc, setDoc] = useState(initialDoc);
  const [isEditing, setIsEditing] = useState(false);
  const [isFavorited, setIsFavorited] = useState(initialFavorited);
  const [editTitle, setEditTitle] = useState(doc.title);
  const [editContent, setEditContent] = useState<Json | null>(doc.content);
  const [editEmoji, setEditEmoji] = useState(doc.emoji || "📄");
  const [saving, setSaving] = useState(false);

  const handleContentUpdate = useCallback((json: Json) => {
    setEditContent(json);
  }, []);

  async function saveEdits() {
    setSaving(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          emoji: editEmoji,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      const { document: updated } = await res.json();
      setDoc(updated);
      setIsEditing(false);
      toast({ title: "Saved", variant: "default" });
    } catch {
      toast({ title: "Error saving", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish() {
    const newStatus = doc.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      const { document: updated } = await res.json();
      setDoc(updated);
      toast({
        title: newStatus === "published" ? "Published!" : "Moved to drafts",
        description:
          newStatus === "published"
            ? "This doc is now searchable via AI."
            : "Hidden from AI search.",
      });
    }
  }

  async function toggleVerified() {
    const res = await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_verified: !doc.is_verified }),
    });
    if (res.ok) {
      const { document: updated } = await res.json();
      setDoc(updated);
      toast({
        title: updated.is_verified ? "Marked as verified" : "Verification removed",
      });
    }
  }

  async function toggleFavorite() {
    if (isFavorited) {
      await fetch(`/api/documents/${doc.id}/favorite`, { method: "DELETE" });
    } else {
      await fetch(`/api/documents/${doc.id}/favorite`, { method: "POST" });
    }
    setIsFavorited(!isFavorited);
  }

  async function deleteDoc() {
    if (!confirm("Delete this document? This can't be undone.")) return;
    const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Document deleted" });
      router.push("/docs");
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Back button */}
        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          All documents
        </Link>

        {/* Document header */}
        <div className="mb-8">
          {isEditing ? (
            <input
              type="text"
              value={editEmoji}
              onChange={(e) => setEditEmoji(e.target.value)}
              className="text-4xl mb-3 block w-16 text-center bg-transparent border-b border-gray-200 focus:outline-none focus:border-blue-400"
              maxLength={2}
            />
          ) : (
            <span className="text-4xl block mb-3">{doc.emoji || "📄"}</span>
          )}

          {isEditing ? (
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full text-3xl font-bold text-gray-900 border-b border-gray-200 focus:outline-none focus:border-blue-400 pb-1 bg-transparent"
              autoFocus
            />
          ) : (
            <h1 className="text-3xl font-bold text-gray-900">{doc.title || "Untitled"}</h1>
          )}

          {/* Meta bar */}
          <div className="flex items-center gap-3 mt-4 flex-wrap">
            {/* Status */}
            {doc.status === "published" ? (
              <Badge variant="success" className="gap-1">
                <Globe className="w-3 h-3" /> Published
              </Badge>
            ) : (
              <Badge variant="secondary" className="gap-1">
                <FileText className="w-3 h-3" /> Draft
              </Badge>
            )}

            {/* Verified */}
            {doc.is_verified && (
              <Badge variant="success" className="gap-1">
                <Shield className="w-3 h-3" /> Verified
              </Badge>
            )}

            {/* Meta info */}
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Updated {formatRelativeDate(doc.updated_at)}
            </span>
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {doc.view_count} views
            </span>
            {doc.reading_time_minutes > 0 && (
              <span className="text-xs text-gray-400">{doc.reading_time_minutes} min read</span>
            )}

            {/* Author */}
            {author && (
              <span className="text-xs text-gray-400">
                by {author.full_name || author.email}
              </span>
            )}

            {/* Actions */}
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={toggleFavorite}
                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                title={isFavorited ? "Remove from favorites" : "Add to favorites"}
              >
                {isFavorited ? (
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                ) : (
                  <StarOff className="w-4 h-4 text-gray-400" />
                )}
              </button>

              {canEdit && !isEditing && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                    className="gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </Button>

                  {isAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleVerified}
                      className={`gap-1.5 ${doc.is_verified ? "text-green-600" : ""}`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      {doc.is_verified ? "Verified" : "Verify"}
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={togglePublish}
                    className="gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {doc.status === "published" ? "Unpublish" : "Publish"}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={deleteDoc}
                    className="text-red-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </>
              )}

              {isEditing && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                    disabled={saving}
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </Button>
                  <Button size="sm" onClick={saveEdits} disabled={saving} className="gap-1.5">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <TiptapEditor
            content={isEditing ? editContent || doc.content || undefined : doc.content || undefined}
            onUpdate={handleContentUpdate}
            editable={isEditing}
            placeholder="This document is empty. Click Edit to add content."
          />
        </div>

        {/* Verified footer */}
        {doc.is_verified && doc.verified_at && (
          <div className="mt-4 flex items-center gap-2 text-sm text-green-600 bg-green-50 px-4 py-2 rounded-lg">
            <Shield className="w-4 h-4" />
            <span>
              Verified official source · Last verified {formatDate(doc.verified_at)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
