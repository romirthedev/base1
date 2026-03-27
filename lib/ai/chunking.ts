/**
 * Chunking strategy: recursive text splitting with ~500 token target
 * and ~50 token overlap. We approximate tokens as words * 1.3.
 */

const TARGET_CHUNK_TOKENS = 500;
const OVERLAP_TOKENS = 50;
const WORDS_PER_TOKEN = 0.75; // approximate

function estimateTokens(text: string): number {
  return Math.ceil(text.split(/\s+/).filter(Boolean).length / WORDS_PER_TOKEN);
}

function splitOnSeparators(text: string, separators: string[]): string[] {
  if (separators.length === 0) {
    // Fall back to character splitting
    return [text];
  }

  const [separator, ...remainingSeparators] = separators;
  const parts = text.split(separator).filter((p) => p.trim());

  if (parts.length === 1) {
    return splitOnSeparators(text, remainingSeparators);
  }

  return parts;
}

function mergeChunks(chunks: string[], targetTokens: number, overlap: number): string[] {
  const merged: string[] = [];
  let current = "";
  let overlapBuffer = "";

  for (const chunk of chunks) {
    const candidateText = current ? current + "\n\n" + chunk : chunk;

    if (estimateTokens(candidateText) > targetTokens && current) {
      merged.push(current.trim());

      // Build overlap from end of current chunk
      const words = current.split(/\s+/);
      const overlapWordCount = Math.ceil(overlap * WORDS_PER_TOKEN);
      overlapBuffer = words.slice(-overlapWordCount).join(" ");

      current = overlapBuffer ? overlapBuffer + "\n\n" + chunk : chunk;
    } else {
      current = candidateText;
    }
  }

  if (current.trim()) {
    merged.push(current.trim());
  }

  return merged;
}

export function chunkText(text: string): string[] {
  if (!text || !text.trim()) return [];

  // Clean up the text
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

  // If short enough, return as single chunk
  if (estimateTokens(cleaned) <= TARGET_CHUNK_TOKENS) {
    return [cleaned];
  }

  // Recursive splitting: try these separators in order
  const separators = ["\n\n", "\n", ". ", " "];
  const parts = splitOnSeparators(cleaned, separators);

  const chunks = mergeChunks(parts, TARGET_CHUNK_TOKENS, OVERLAP_TOKENS);

  // Filter empty chunks and ensure minimum size
  return chunks.filter((c) => c.trim().length > 50);
}

export function estimateChunkTokens(chunk: string): number {
  return estimateTokens(chunk);
}
