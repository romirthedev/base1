"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Search,
  FileText,
  BarChart3,
  Settings,
  Plus,
  FolderOpen,
  Zap,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { FolderTree } from "@/components/docs/FolderTree";

interface SidebarProps {
  workspaceId: string;
  workspaceName: string;
}

const navItems = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/search", label: "AI Search", icon: Zap },
  { href: "/docs", label: "All Docs", icon: FileText },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/import", label: "Import", icon: Upload },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ workspaceId, workspaceName }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useUser();

  return (
    <aside className="w-60 flex-shrink-0 flex flex-col h-full bg-gray-50 border-r border-gray-200">
      {/* Workspace header */}
      <div className="px-3 py-4 border-b border-gray-200">
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {workspaceName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-gray-900 truncate">{workspaceName}</div>
            <div className="text-xs text-gray-500 truncate">{user?.emailAddresses[0]?.emailAddress}</div>
          </div>
        </div>
      </div>

      {/* New doc button */}
      <div className="px-3 py-3">
        <Button asChild size="sm" className="w-full gap-2 justify-start">
          <Link href="/docs/new">
            <Plus className="w-4 h-4" />
            New document
          </Link>
        </Button>
      </div>

      <ScrollArea className="flex-1 px-2">
        {/* Main nav */}
        <nav className="space-y-0.5 mb-4">
          {navItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                )}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="border-t border-gray-200 my-2" />

        {/* Folder tree */}
        <div className="mb-4">
          <div className="flex items-center justify-between px-2.5 mb-1">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
              Folders
            </span>
            <button
              className="p-0.5 rounded hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
              title="New folder"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <FolderTree workspaceId={workspaceId} />
        </div>
      </ScrollArea>

      {/* Bottom search shortcut */}
      <div className="px-3 py-3 border-t border-gray-200">
        <Link
          href="/search"
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 text-gray-400 text-sm hover:border-blue-300 hover:text-gray-600 transition-colors shadow-sm"
        >
          <Search className="w-4 h-4" />
          <span>Ask anything...</span>
          <kbd className="ml-auto text-xs bg-gray-100 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
        </Link>
      </div>
    </aside>
  );
}
