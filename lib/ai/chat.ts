import Anthropic from "@anthropic-ai/sdk";
import { searchSimilarChunks, type ChunkMatch } from "./embeddings";
import { createServiceRoleClient } from "@/lib/supabase/server";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a knowledgeable assistant for an internal company knowledge base.

Your job is to answer questions using ONLY the provided context documents. Follow these rules strictly:

1. Answer using ONLY information from the provided context. Never use outside knowledge.
2. Always cite your sources by referencing the document title and linking it as [Document Title](doc:DOCUMENT_ID).
3. If the context doesn't contain enough information to answer the question, say clearly: "I don't have enough information in the knowledge base to answer this question. You might want to create a document about this topic."
4. Be concise and direct. Use bullet points or numbered lists when appropriate.
5. If multiple documents contain relevant information, synthesize them into a comprehensive answer.
6. Indicate if a document is verified/authoritative by noting it as an official source.

Format your response in markdown.`;

export interface ChatSource {
  documentId: string;
  documentTitle: string;
  similarity: number;
  isVerified: boolean;
}

export interface ChatResult {
  answer: string;
  sources: ChatSource[];
  hadResults: boolean;
}

function buildContextString(chunks: ChunkMatch[]): string {
  // Group chunks by document
  const byDoc = new Map<string, ChunkMatch[]>();
  for (const chunk of chunks) {
    const existing = byDoc.get(chunk.documentId) || [];
    byDoc.set(chunk.documentId, [...existing, chunk]);
  }

  const sections: string[] = [];
  for (const [docId, docChunks] of byDoc) {
    const title = docChunks[0].documentTitle;
    const isVerified = docChunks[0].isVerified;
    const content = docChunks
      .sort((a, b) => a.chunkIndex - b.chunkIndex)
      .map((c) => c.chunkText)
      .join("\n\n");

    sections.push(
      `---\nDocument ID: ${docId}\nTitle: ${title}${isVerified ? " [VERIFIED/OFFICIAL]" : ""}\nContent:\n${content}`
    );
  }

  return sections.join("\n\n");
}

export async function* streamChatAnswer(
  query: string,
  workspaceId: string,
  userId: string,
  channel: "web" | "slack" | "api" = "web"
): AsyncGenerator<
  | { type: "sources"; sources: ChatSource[] }
  | { type: "chunk"; text: string }
  | { type: "done"; queryId: string }
> {
  const startTime = Date.now();
  const supabase = createServiceRoleClient();

  // Retrieve relevant chunks
  const chunks = await searchSimilarChunks(query, workspaceId, 12, 0.6);

  // Deduplicate by document and sort verified docs first
  const uniqueDocs = new Map<string, ChunkMatch>();
  for (const chunk of chunks) {
    if (!uniqueDocs.has(chunk.documentId)) {
      uniqueDocs.set(chunk.documentId, chunk);
    }
  }

  const sources: ChatSource[] = Array.from(uniqueDocs.values())
    .sort((a, b) => (b.isVerified ? 1 : 0) - (a.isVerified ? 1 : 0))
    .slice(0, 5)
    .map((c) => ({
      documentId: c.documentId,
      documentTitle: c.documentTitle,
      similarity: c.similarity,
      isVerified: c.isVerified,
    }));

  yield { type: "sources", sources };

  const hadResults = chunks.length > 0;
  let fullAnswer = "";

  if (!hadResults) {
    const noAnswer =
      "I don't have enough information in the knowledge base to answer this question. You might want to create a document about this topic.";
    yield { type: "chunk", text: noAnswer };
    fullAnswer = noAnswer;
  } else {
    const contextString = buildContextString(chunks);
    const userMessage = `Context documents:\n${contextString}\n\n---\nQuestion: ${query}`;

    const stream = await anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        fullAnswer += event.delta.text;
        yield { type: "chunk", text: event.delta.text };
      }
    }
  }

  const responseTimeMs = Date.now() - startTime;

  // Log the query for analytics
  const { data: queryRecord } = await supabase
    .from("search_queries")
    .insert({
      workspace_id: workspaceId,
      user_id: userId,
      query,
      answer: fullAnswer,
      source_document_ids: sources.map((s) => s.documentId),
      had_results: hadResults,
      response_time_ms: responseTimeMs,
      channel,
    })
    .select("id")
    .single();

  yield { type: "done", queryId: queryRecord?.id || "" };
}

export async function getChatAnswer(
  query: string,
  workspaceId: string,
  userId: string,
  channel: "web" | "slack" | "api" = "web"
): Promise<ChatResult> {
  let answer = "";
  let sources: ChatSource[] = [];

  for await (const event of streamChatAnswer(query, workspaceId, userId, channel)) {
    if (event.type === "sources") sources = event.sources;
    else if (event.type === "chunk") answer += event.text;
  }

  return { answer, sources, hadResults: sources.length > 0 };
}
