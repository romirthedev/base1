"use client";

import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Search, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-gray-200 bg-white flex-shrink-0">
      <div className="flex items-center gap-3">
        {title && (
          <h1 className="text-base font-semibold text-gray-900">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-gray-500 hidden md:flex"
          onClick={() => router.push("/search")}
        >
          <Search className="w-4 h-4" />
          <span className="text-sm">Search</span>
          <kbd className="text-xs bg-gray-100 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
        </Button>

        <Button variant="ghost" size="icon" className="text-gray-500">
          <Bell className="w-4 h-4" />
        </Button>

        <UserButton afterSignOutUrl="/" />
      </div>
    </header>
  );
}
