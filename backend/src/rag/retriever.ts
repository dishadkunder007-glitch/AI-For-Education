import { env } from '../config/env.js';
import { queryVectorSimilarity } from '../database/prismaClient.js';
import { RetrievedChunkDTO, StudentAcademicContext } from '../models/types.js';
import { generateEmbedding } from './embeddingProvider.js';
import { sanitizeRetrievedContext } from '../agents/safetyGuard.js';

export interface RetrieveCurriculumParams {
  query: string;
  context: StudentAcademicContext;
  subjectOverride?: string;
  chapterOverride?: string;
  limit?: number;
}

const ragResultCache = new Map<string, { chunks: RetrievedChunkDTO[]; expiresAt: number }>();

export function clearRagCache(): void {
  ragResultCache.clear();
}

/**
 * Retrieves top curriculum chunks strictly filtered to the student's education stage,
 * class/stream, subject, and language using PostgreSQL pgvector cosine similarity.
 */
export async function retrieveCurriculumChunks(
  params: RetrieveCurriculumParams
): Promise<RetrievedChunkDTO[]> {
  const { query, context, subjectOverride, chapterOverride, limit = env.ragTopK } = params;
  const effectiveLimit = Math.min(6, Math.max(1, limit));
  const effectiveSubject = subjectOverride || context.activeSubject;
  const effectiveChapter = chapterOverride || context.activeChapter;

  const cacheKey = JSON.stringify([
    context.educationStage,
    context.classLevel,
    context.stream || '',
    effectiveSubject || '',
    effectiveChapter || '',
    context.preferredLanguage || '',
    effectiveLimit,
    query.trim().toLowerCase().slice(0, 180),
  ]);
  const cached = ragResultCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.chunks;
  }

  const queryForEmbedding = [
    query,
    context.classLevel,
    context.stream,
    effectiveSubject,
    effectiveChapter,
  ]
    .filter(Boolean)
    .join(' ');

  const { vector } = await generateEmbedding(queryForEmbedding);

  let rows = await queryVectorSimilarity({
    queryVector: vector,
    educationStage: context.educationStage,
    classLevel: context.classLevel,
    stream: context.educationStage === 'puc' ? context.stream || undefined : undefined,
    subject: effectiveSubject,
    chapter: effectiveChapter,
    language: context.preferredLanguage,
    limit: effectiveLimit * 2,
  });

  // Fallback broadening: if chapter+subject filter returned zero rows, relax chapter filter only (keep stage/class/stream/subject)
  if (rows.length === 0 && effectiveChapter) {
    rows = await queryVectorSimilarity({
      queryVector: vector,
      educationStage: context.educationStage,
      classLevel: context.classLevel,
      stream: context.educationStage === 'puc' ? context.stream || undefined : undefined,
      subject: effectiveSubject,
      language: context.preferredLanguage,
      limit: effectiveLimit * 2,
    });
  }

  // Fallback broadening 2: if strict subject spelling differed (e.g., Physics vs Science), keep strict stage + classLevel + stream
  if (rows.length === 0 && effectiveSubject) {
    rows = await queryVectorSimilarity({
      queryVector: vector,
      educationStage: context.educationStage,
      classLevel: context.classLevel,
      stream: context.educationStage === 'puc' ? context.stream || undefined : undefined,
      language: context.preferredLanguage,
      limit: effectiveLimit * 2,
    });
  }

  const finalChunks = rows
    .filter((r) => Number(r.similarity) >= env.ragMinSimilarity)
    .slice(0, effectiveLimit)
    .map((r) => ({
      ...r,
      content: sanitizeRetrievedContext(r.content).slice(0, env.ragChunkMaxChars * 2),
      similarity: Number(Number(r.similarity).toFixed(4)),
    }));

  if (ragResultCache.size >= 150) {
    const oldest = ragResultCache.keys().next().value;
    if (oldest) ragResultCache.delete(oldest);
  }
  ragResultCache.set(cacheKey, {
    chunks: finalChunks,
    expiresAt: Date.now() + env.ragCacheTtlMs,
  });

  return finalChunks;
}
