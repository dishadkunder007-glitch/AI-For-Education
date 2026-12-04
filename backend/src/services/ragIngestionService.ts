import { prisma, upsertChunkVector } from '../database/prismaClient.js';
import { cleanDocumentText, splitIntoChunks } from '../utils/chunker.js';
import { generateEmbedding } from '../rag/embeddingProvider.js';
import { clearRagCache } from '../rag/retriever.js';

export interface CurriculumDocInput {
  sourceKey: string;
  title: string;
  sourceType:
    | 'chapter_summary'
    | 'moral_story'
    | 'early_card'
    | 'career_guide'
    | 'practical_lab'
    | 'uploaded_material';
  educationStage: 'early' | 'school' | 'puc';
  classLevel?: string | null;
  board?: string | null;
  stream?: string | null;
  subject: string;
  chapter?: string | null;
  topic?: string | null;
  language?: string;
  content: string;
}

export async function ingestCurriculumDocument(input: CurriculumDocInput): Promise<{
  documentId: string;
  sourceKey: string;
  chunksCreated: number;
  embeddingModel: string;
}> {
  const cleanedContent = cleanDocumentText(input.content);
  const language = input.language || 'English';

  const existing = await prisma.curriculumDocument.findUnique({
    where: { sourceKey: input.sourceKey },
    select: { id: true, content: true },
  });

  if (existing && existing.content === cleanedContent) {
    const existingChunks = await prisma.documentChunk.count({
      where: { documentId: existing.id },
    });
    if (existingChunks > 0) {
      return {
        documentId: existing.id,
        sourceKey: input.sourceKey,
        chunksCreated: existingChunks,
        embeddingModel: 'cached',
      };
    }
  }

  const doc = await prisma.curriculumDocument.upsert({
    where: { sourceKey: input.sourceKey },
    create: {
      sourceKey: input.sourceKey,
      title: input.title,
      sourceType: input.sourceType,
      educationStage: input.educationStage,
      classLevel: input.classLevel ?? null,
      board: input.board ?? null,
      stream: input.stream ?? null,
      subject: input.subject,
      chapter: input.chapter ?? null,
      topic: input.topic ?? null,
      language,
      content: cleanedContent,
    },
    update: {
      title: input.title,
      sourceType: input.sourceType,
      educationStage: input.educationStage,
      classLevel: input.classLevel ?? null,
      board: input.board ?? null,
      stream: input.stream ?? null,
      subject: input.subject,
      chapter: input.chapter ?? null,
      topic: input.topic ?? null,
      language,
      content: cleanedContent,
    },
  });

  // Replace chunks cleanly on document update
  await prisma.documentChunk.deleteMany({
    where: { documentId: doc.id },
  });

  const chunks = splitIntoChunks(cleanedContent, 750, 120);
  let lastModel = 'anviksha-lexical-384';

  for (const ch of chunks) {
    const metadataPrefix = [
      input.educationStage,
      input.classLevel,
      input.stream,
      input.subject,
      input.chapter,
      input.topic,
      input.title,
    ]
      .filter(Boolean)
      .join(' | ');

    const textForEmbedding = `${metadataPrefix}\n${ch.content}`;
    const emb = await generateEmbedding(textForEmbedding);
    lastModel = emb.model;

    const createdChunk = await prisma.documentChunk.create({
      data: {
        documentId: doc.id,
        chunkIndex: ch.index,
        content: ch.content,
        tokenCount: ch.tokenCount,
        metadata: {
          title: input.title,
          subject: input.subject,
          chapter: input.chapter ?? null,
          classLevel: input.classLevel ?? null,
          stream: input.stream ?? null,
        },
      },
    });

    await upsertChunkVector(createdChunk.id, emb.vector, emb.model, emb.dimensions);
  }

  clearRagCache();

  return {
    documentId: doc.id,
    sourceKey: doc.sourceKey,
    chunksCreated: chunks.length,
    embeddingModel: lastModel,
  };
}
