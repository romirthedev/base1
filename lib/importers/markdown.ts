/**
 * Markdown / plain text importer.
 * Converts markdown to Tiptap JSON and creates documents.
 */
import { markdownToTiptapJson } from "./notion";

export interface ParsedFile {
  title: string;
  content: Record<string, unknown>;
  contentText: string;
}

export function parseMarkdownFile(filename: string, content: string): ParsedFile {
  // Extract title from first H1 or filename
  const h1Match = content.match(/^#\s+(.+)$/m);
  const title = h1Match ? h1Match[1] : filename.replace(/\.(md|txt|markdown)$/i, "");

  // Remove the first H1 if it's being used as title
  const bodyContent = h1Match ? content.replace(h1Match[0], "").trim() : content;

  return {
    title,
    content: markdownToTiptapJson(bodyContent),
    contentText: content.replace(/[#*`>\[\]_~]/g, "").trim(),
  };
}

export async function parseHtmlFile(filename: string, htmlContent: string): Promise<ParsedFile> {
  const TurndownService = (await import("turndown")).default;
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
  });

  const markdown = td.turndown(htmlContent);

  // Extract title from HTML title tag or h1
  const titleMatch =
    htmlContent.match(/<title>([^<]+)<\/title>/i) ||
    htmlContent.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  const title = titleMatch ? titleMatch[1] : filename.replace(/\.(html|htm)$/i, "");

  return {
    title,
    content: markdownToTiptapJson(markdown),
    contentText: markdown.replace(/[#*`>\[\]_~]/g, "").trim(),
  };
}
