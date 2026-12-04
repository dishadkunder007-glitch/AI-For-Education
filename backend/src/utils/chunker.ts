export interface TextChunk {
  index: number;
  content: string;
  tokenCount: number;
}

/**
 * Clean extracted textbook / study material text and divide into
 * overlapping semantic chunks suitable for pgvector RAG retrieval.
 */
export function cleanDocumentText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).length * 1.3));
}

export function splitIntoChunks(
  rawText: string,
  maxChars = 750,
  overlapChars = 120
): TextChunk[] {
  const cleaned = cleanDocumentText(rawText);
  if (!cleaned) return [];

  if (cleaned.length <= maxChars) {
    return [{ index: 0, content: cleaned, tokenCount: estimateTokens(cleaned) }];
  }

  const paragraphs = cleaned.split(/\n{2,}/);
  const chunks: TextChunk[] = [];
  let buffer = '';

  const pushChunk = (txt: string) => {
    const trimmed = txt.trim();
    if (!trimmed) return;
    chunks.push({
      index: chunks.length,
      content: trimmed,
      tokenCount: estimateTokens(trimmed),
    });
  };

  for (const para of paragraphs) {
    if ((buffer + '\n\n' + para).trim().length <= maxChars) {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
      continue;
    }

    if (buffer) {
      pushChunk(buffer);
      const tail = buffer.slice(Math.max(0, buffer.length - overlapChars)).trim();
      buffer = tail ? `${tail}\n\n${para}` : para;
    } else {
      buffer = para;
    }

    // Handle very long single paragraphs cleanly along sentence boundaries
    while (buffer.length > maxChars) {
      let cut = buffer.lastIndexOf('. ', maxChars);
      if (cut < Math.floor(maxChars * 0.45)) cut = buffer.lastIndexOf(' ', maxChars);
      if (cut <= 0) cut = maxChars;
      const head = buffer.slice(0, cut + 1);
      pushChunk(head);
      const tailStart = Math.max(0, cut + 1 - overlapChars);
      buffer = buffer.slice(tailStart).trim();
    }
  }

  if (buffer) pushChunk(buffer);
  return chunks;
}
