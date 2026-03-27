/**
 * Notion importer — uses the Notion Public API.
 * Requires a Notion integration token with access to the pages.
 */

export interface NotionPage {
  id: string;
  title: string;
  content: string;
  lastEditedAt: string;
}

export async function fetchNotionPages(
  integrationToken: string,
  databaseId?: string
): Promise<NotionPage[]> {
  const headers = {
    Authorization: `Bearer ${integrationToken}`,
    "Notion-Version": "2022-06-28",
    "Content-Type": "application/json",
  };

  let pageIds: string[] = [];

  if (databaseId) {
    // Query all pages in a specific database
    const res = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: "POST",
      headers,
      body: JSON.stringify({ page_size: 100 }),
    });
    const data = await res.json();
    pageIds = (data.results || []).map((p: { id: string }) => p.id);
  } else {
    // Search for all accessible pages
    const res = await fetch("https://api.notion.com/v1/search", {
      method: "POST",
      headers,
      body: JSON.stringify({
        filter: { property: "object", value: "page" },
        page_size: 100,
      }),
    });
    const data = await res.json();
    pageIds = (data.results || []).map((p: { id: string }) => p.id);
  }

  // Fetch each page's content
  const pages: NotionPage[] = [];
  for (const pageId of pageIds) {
    try {
      const page = await fetchNotionPage(pageId, headers);
      if (page) pages.push(page);
    } catch {
      // Skip pages we can't read
    }
  }

  return pages;
}

async function fetchNotionPage(
  pageId: string,
  headers: Record<string, string>
): Promise<NotionPage | null> {
  // Get page metadata
  const metaRes = await fetch(`https://api.notion.com/v1/pages/${pageId}`, { headers });
  if (!metaRes.ok) return null;
  const meta = await metaRes.json();

  // Extract title
  let title = "Untitled";
  const titleProp = meta.properties?.title || meta.properties?.Name;
  if (titleProp?.title?.[0]?.plain_text) {
    title = titleProp.title[0].plain_text;
  }

  // Get blocks (content)
  const blocksRes = await fetch(
    `https://api.notion.com/v1/blocks/${pageId}/children?page_size=100`,
    { headers }
  );
  if (!blocksRes.ok) return null;
  const blocksData = await blocksRes.json();

  const content = blocksToMarkdown(blocksData.results || []);

  return {
    id: pageId,
    title,
    content,
    lastEditedAt: meta.last_edited_time,
  };
}

function blocksToMarkdown(blocks: Record<string, unknown>[]): string {
  return blocks
    .map((block) => {
      const type = block.type as string;
      const data = block[type] as Record<string, unknown>;
      const richText = (data?.rich_text as Array<{ plain_text: string }>) || [];
      const text = richText.map((r) => r.plain_text).join("");

      switch (type) {
        case "heading_1":
          return `# ${text}`;
        case "heading_2":
          return `## ${text}`;
        case "heading_3":
          return `### ${text}`;
        case "paragraph":
          return text || "";
        case "bulleted_list_item":
          return `- ${text}`;
        case "numbered_list_item":
          return `1. ${text}`;
        case "quote":
          return `> ${text}`;
        case "code":
          return `\`\`\`\n${text}\n\`\`\``;
        case "divider":
          return "---";
        case "callout":
          return `> **Note:** ${text}`;
        default:
          return text;
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

export function markdownToTiptapJson(markdown: string): Record<string, unknown> {
  // Simple conversion from markdown to Tiptap-compatible JSON
  const lines = markdown.split("\n");
  const content: Record<string, unknown>[] = [];

  for (const line of lines) {
    if (!line.trim()) continue;

    if (line.startsWith("# ")) {
      content.push({
        type: "heading",
        attrs: { level: 1 },
        content: [{ type: "text", text: line.slice(2) }],
      });
    } else if (line.startsWith("## ")) {
      content.push({
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: line.slice(3) }],
      });
    } else if (line.startsWith("### ")) {
      content.push({
        type: "heading",
        attrs: { level: 3 },
        content: [{ type: "text", text: line.slice(4) }],
      });
    } else if (line.startsWith("- ")) {
      content.push({
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: line.slice(2) }],
              },
            ],
          },
        ],
      });
    } else if (line.startsWith("> ")) {
      content.push({
        type: "blockquote",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: line.slice(2) }],
          },
        ],
      });
    } else if (line === "---") {
      content.push({ type: "horizontalRule" });
    } else {
      content.push({
        type: "paragraph",
        content: line ? [{ type: "text", text: line }] : [],
      });
    }
  }

  return { type: "doc", content };
}
