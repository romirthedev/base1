import OpenAI from "openai";
import { chunkText, estimateChunkTokens } from "./chunking";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { chunkArray } from "@/lib/utils";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSIONS = 1536;
const BATCH_SIZE = 100; // OpenAI batch limit

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.replace(/\n/g, " "),
    dimensions: EMBEDDING_DIMENSIONS,
  });
  return response.data[0].embedding;
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const allEmbeddings: number[][] = [];

  for (const batch of chunkArray(texts, BATCH_SIZE)) {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch.map((t) => t.replace(/\n/g, " ")),
      dimensions: EMBEDDING_DIMENSIONS,
    });
    allEmbeddings.push(...response.data.map((d) => d.embedding));
  }

  return allEmbeddings;
}

export async function indexDocument(
  documentId: string,
  workspaceId: string,
  text: string
): Promise<void> {
  const supabase = createServiceRoleClient();

  // Delete existing chunks for this document
  await supabase
    .from("document_chunks")
    .delete()
    .eq("document_id", documentId);

  if (!text || !text.trim()) return;

  const chunks = chunkText(text);
  if (chunks.length === 0) return;

  // Generate all embeddings in batches
  const embeddings = await generateEmbeddings(chunks);

  // Insert chunks with embeddings
  const rows = chunks.map((chunk, i) => ({
    document_id: documentId,
    workspace_id: workspaceId,
    chunk_text: chunk,
    chunk_index: i,
    token_count: estimateChunkTokens(chunk),
    embedding: embeddings[i] as unknown as string, // Supabase vector type
  }));

  const { error } = await supabase.from("document_chunks").insert(rows);
  if (error) throw new Error(`Failed to index document: ${error.message}`);
}

export async function deleteDocumentIndex(documentId: string): Promise<void> {
  const supabase = createServiceRoleClient();
  await supabase.from("document_chunks").delete().eq("document_id", documentId);
}

export interface ChunkMatch {
  id: string;
  documentId: string;
  documentTitle: string;
  chunkText: string;
  chunkIndex: number;
  similarity: number;
  isVerified: boolean;
}

export async function searchSimilarChunks(
  query: string,
  workspaceId: string,
  matchCount = 10,
  matchThreshold = 0.65
): Promise<ChunkMatch[]> {
  const queryEmbedding = await generateEmbedding(query);
  const supabase = createServiceRoleClient();

  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: queryEmbedding as unknown as string[],
    match_workspace_id: workspaceId,
    match_count: matchCount,
    match_threshold: matchThreshold,
  });

  if (error) throw new Error(`Vector search failed: ${error.message}`);

  return (data || []).map((row) => ({
    id: row.id,
    documentId: row.document_id,
    documentTitle: row.document_title,
    chunkText: row.chunk_text,
    chunkIndex: row.chunk_index,
    similarity: row.similarity,
    isVerified: row.is_verified,
  }));
}
