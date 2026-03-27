"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  ChevronDown,
  FolderOpen,
  Folder,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface FolderNode {
  id: string;
  name: string;
  icon: string | null;
  parent_id: string | null;
  children?: FolderNode[];
  documents?: { id: string; title: string; emoji: string | null }[];
}

interface FolderTreeProps {
  workspaceId: string;
}

function FolderItem({
  folder,
  depth = 0,
}: {
  folder: FolderNode;
  depth?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const pathname = usePathname();
  const hasChildren =
    (folder.children && folder.children.length > 0) ||
    (folder.documents && folder.documents.length > 0);

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors text-left",
          { "pl-4": depth === 1, "pl-6": depth === 2, "pl-8": depth >= 3 }
        )}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
          )
        ) : (
          <span className="w-3.5 h-3.5 flex-shrink-0" />
        )}
        {expanded ? (
          <FolderOpen className="w-3.5 h-3.5 flex-shrink-0 text-blue-500" />
        ) : (
          <Folder className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
        )}
        <span className="truncate">{folder.name}</span>
      </button>

      {expanded && hasChildren && (
        <div>
          {folder.children?.map((child) => (
            <FolderItem key={child.id} folder={child} depth={depth + 1} />
          ))}
          {folder.documents?.map((doc) => (
            <Link
              key={doc.id}
              href={`/docs/${doc.id}`}
              className={cn(
                "flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors",
                pathname === `/docs/${doc.id}`
                  ? "bg-blue-50 text-blue-700"
                  : "",
                depth === 0 && "pl-6",
                depth === 1 && "pl-8",
                depth >= 2 && "pl-10"
              )}
            >
              <span className="w-3.5 text-center text-xs">{doc.emoji || "📄"}</span>
              <span className="truncate">{doc.title || "Untitled"}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function FolderTree({ workspaceId }: FolderTreeProps) {
  const [folders, setFolders] = useState<FolderNode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/folders?workspaceId=${workspaceId}`);
        if (res.ok) {
          const data = await res.json();
          setFolders(data.folders || []);
        }
      } catch {
        // Silently fail — non-critical
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [workspaceId]);

  if (loading) {
    return (
      <div className="px-2 space-y-1">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-7 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (folders.length === 0) {
    return (
      <p className="px-4 text-xs text-gray-400 py-2">No folders yet</p>
    );
  }

  return (
    <div className="space-y-0.5">
      {folders.map((folder) => (
        <FolderItem key={folder.id} folder={folder} />
      ))}
    </div>
  );
}
