import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FileSearch } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-center px-4">
      <FileSearch className="w-16 h-16 text-gray-200 mb-6" />
      <h1 className="text-4xl font-bold text-gray-900 mb-2">404</h1>
      <p className="text-gray-500 mb-8">The page or document you&apos;re looking for doesn&apos;t exist.</p>
      <div className="flex items-center gap-3">
        <Button asChild variant="outline">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
        <Button asChild>
          <Link href="/search">Search knowledge base</Link>
        </Button>
      </div>
    </div>
  );
}
