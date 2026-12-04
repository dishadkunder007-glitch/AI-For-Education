import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite/vector';
import { PrismaClient } from '@prisma/client';
import { PrismaPGlite } from 'pglite-prisma-adapter';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = fs.existsSync(path.resolve(__dirname, '../../prisma'))
  ? path.resolve(__dirname, '../..')
  : path.resolve(__dirname, '../../..');

const isPglite = env.databaseUrl.startsWith('pglite://') || env.databaseUrl === 'memory://';

let pgliteClient: PGlite | null = null;

function resolvePgliteTarget(dbUrl: string): string {
  if (dbUrl === 'memory://' || dbUrl === 'pglite://memory') return 'memory://';
  const rawPath = dbUrl.replace(/^pglite:\/\//, '');
  const resolved = path.isAbsolute(rawPath)
    ? rawPath
    : path.resolve(backendRoot, rawPath);
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

function createPrismaInstance(): PrismaClient {
  if (isPglite) {
    const target = resolvePgliteTarget(env.databaseUrl);
    pgliteClient = new PGlite(target, {
      extensions: { vector },
    });
    const adapter = new PrismaPGlite(pgliteClient);
    return new PrismaClient({
      adapter: adapter as unknown as NonNullable<ConstructorParameters<typeof PrismaClient>[0]>['adapter'],
    });
  }
  return new PrismaClient();
}

export const prisma: PrismaClient = createPrismaInstance();

let dbInitialized = false;

export async function initializeDatabase(): Promise<void> {
  if (dbInitialized) return;

  if (isPglite && pgliteClient) {
    await pgliteClient.waitReady;
    const migrationsDir = path.join(backendRoot, 'prisma', 'migrations');
    for (const folder of [
      '0001_init',
      '0002_teach_back_and_mistake_autopsy',
      '0003_google_auth',
      '0004_apex_learning_check',
    ]) {
      const sqlPath = path.join(migrationsDir, folder, 'migration.sql');
      if (fs.existsSync(sqlPath)) {
        await pgliteClient.exec(fs.readFileSync(sqlPath, 'utf8'));
      }
    }
    logger.info('PostgreSQL (PGlite + pgvector) initialized and schema verified', {
      mode: env.databaseUrl.includes('memory') ? 'memory' : 'disk',
    });
  } else {
    await prisma.$queryRawUnsafe('SELECT 1');
    logger.info('External PostgreSQL connection verified');
  }

  dbInitialized = true;
}

export async function closeDatabase(): Promise<void> {
  await prisma.$disconnect();
  if (pgliteClient) {
    await pgliteClient.close();
    pgliteClient = null;
  }
  dbInitialized = false;
}

export async function upsertChunkVector(
  chunkId: string,
  vec: number[],
  model: string,
  dimensions: number
): Promise<void> {
  const vecLiteral = `[${vec.map((n) => (Number.isFinite(n) ? n : 0)).join(',')}]`;
  const id = `emb_${chunkId}`;
  const jsonText = JSON.stringify(vec);

  if (isPglite && pgliteClient) {
    await pgliteClient.query(
      `
      INSERT INTO "document_embeddings" ("id", "chunkId", "model", "dimensions", "embedding", "embeddingArray")
      VALUES ($1, $2, $3, $4, $5::vector, $6::jsonb)
      ON CONFLICT ("chunkId") DO UPDATE SET
        "model" = EXCLUDED."model",
        "dimensions" = EXCLUDED."dimensions",
        "embedding" = EXCLUDED."embedding",
        "embeddingArray" = EXCLUDED."embeddingArray"
      `,
      [id, chunkId, model, dimensions, vecLiteral, jsonText]
    );
    return;
  }

  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "document_embeddings" ("id", "chunkId", "model", "dimensions", "embedding", "embeddingArray")
    VALUES ($1, $2, $3, $4, $5::vector, $6::jsonb)
    ON CONFLICT ("chunkId") DO UPDATE SET
      "model" = EXCLUDED."model",
      "dimensions" = EXCLUDED."dimensions",
      "embedding" = EXCLUDED."embedding",
      "embeddingArray" = EXCLUDED."embeddingArray"
    `,
    id,
    chunkId,
    model,
    dimensions,
    vecLiteral,
    jsonText
  );
}

export interface VectorSearchRow {
  chunkId: string;
  documentId: string;
  sourceKey: string;
  title: string;
  sourceType: string;
  educationStage: string;
  classLevel: string | null;
  stream: string | null;
  subject: string;
  chapter: string | null;
  topic: string | null;
  language: string;
  content: string;
  similarity: number;
}

export async function queryVectorSimilarity(params: {
  queryVector: number[];
  educationStage?: string;
  classLevel?: string;
  stream?: string;
  subject?: string;
  chapter?: string;
  language?: string;
  limit: number;
}): Promise<VectorSearchRow[]> {
  const vecLiteral = `[${params.queryVector.map((n) => (Number.isFinite(n) ? n : 0)).join(',')}]`;

  const conditions: string[] = ['de.embedding IS NOT NULL'];
  const values: unknown[] = [vecLiteral];

  const pushParam = (val: unknown) => {
    values.push(val);
    return `$${values.length}`;
  };

  if (params.educationStage) {
    const p = pushParam(params.educationStage);
    conditions.push(`cd."educationStage" = ${p}`);
  }
  if (params.classLevel) {
    // Match specific class OR cross-stage general documents (e.g. shared subject summaries) where classLevel is NULL
    const p = pushParam(params.classLevel);
    conditions.push(`(cd."classLevel" = ${p} OR cd."classLevel" IS NULL)`);
  }
  if (params.stream) {
    const p = pushParam(params.stream);
    conditions.push(`(cd."stream" = ${p} OR cd."stream" IS NULL OR cd."stream" = 'All Streams')`);
  }
  if (params.subject) {
    const p = pushParam(params.subject);
    conditions.push(`LOWER(cd."subject") = LOWER(${p})`);
  }
  if (params.chapter) {
    const p = pushParam(`%${params.chapter}%`);
    conditions.push(`cd."chapter" ILIKE ${p}`);
  }
  if (params.language && params.language.toLowerCase() !== 'english') {
    const p = pushParam(params.language);
    conditions.push(`(cd."language" = ${p} OR cd."language" = 'English')`);
  }

  const limitParam = pushParam(params.limit);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      dc."id" AS "chunkId",
      cd."id" AS "documentId",
      cd."sourceKey" AS "sourceKey",
      cd."title" AS "title",
      cd."sourceType" AS "sourceType",
      cd."educationStage" AS "educationStage",
      cd."classLevel" AS "classLevel",
      cd."stream" AS "stream",
      cd."subject" AS "subject",
      cd."chapter" AS "chapter",
      cd."topic" AS "topic",
      cd."language" AS "language",
      dc."content" AS "content",
      (1.0 - (de."embedding" <=> $1::vector))::float AS "similarity"
    FROM "document_embeddings" de
    JOIN "document_chunks" dc ON dc."id" = de."chunkId"
    JOIN "curriculum_documents" cd ON cd."id" = dc."documentId"
    ${whereClause}
    ORDER BY de."embedding" <=> $1::vector ASC
    LIMIT ${limitParam}
  `;

  if (isPglite && pgliteClient) {
    const res = await pgliteClient.query<VectorSearchRow>(sql, values);
    return res.rows;
  }

  const rows = await prisma.$queryRawUnsafe<VectorSearchRow[]>(sql, ...values);
  return rows;
}
