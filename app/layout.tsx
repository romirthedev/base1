import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "KnowBase — AI-Powered Knowledge Base",
    template: "%s | KnowBase",
  },
  description:
    "The knowledge base that actually works. AI search that finds real answers from your team's docs.",
  keywords: ["knowledge base", "AI search", "team wiki", "documentation"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={inter.className}>{children}</body>
      </html>
    </ClerkProvider>
  );
}
