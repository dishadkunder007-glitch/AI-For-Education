import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = fs.existsSync(path.resolve(__dirname, '../../package.json'))
  ? path.resolve(__dirname, '../..')
  : path.resolve(__dirname, '../../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

export type LlmProviderName = 'ollama' | 'gemini' | 'openai';
export type EmbeddingProviderName = 'local' | 'ollama' | 'gemini' | 'openai';

function num(val: string | undefined, fallback: number): number {
  if (val === undefined || val.trim() === '') return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function resolveEnvConfig(source: NodeJS.ProcessEnv = process.env) {
  const llmProvider = ((source.LLM_PROVIDER || 'ollama').toLowerCase() as LlmProviderName);
  const isCloudProvider = llmProvider === 'gemini' || llmProvider === 'openai';

  return {
    nodeEnv: source.NODE_ENV || 'development',
    isProd: source.NODE_ENV === 'production',
    port: num(source.PORT, 4000),
    host: source.HOST || '0.0.0.0',
    apiPrefix: source.API_PREFIX || '/api/v1',

    databaseUrl: source.DATABASE_URL || 'pglite://./data/anviksha-pgdata',

    jwtSecret:
      source.JWT_SECRET ||
      (source.NODE_ENV === 'production'
        ? ''
        : 'anviksha-dev-only-jwt-secret-change-in-production-32ch'),
    jwtExpiresIn: source.JWT_EXPIRES_IN || '7d',
    bcryptRounds: num(source.BCRYPT_ROUNDS, 10),
    googleClientId: (source.GOOGLE_CLIENT_ID || '').trim(),

    corsOrigins: (source.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),

    rateLimitWindowMs: num(source.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    rateLimitMaxRequests: num(source.RATE_LIMIT_MAX_REQUESTS, 300),
    aiRateLimitWindowMs: num(source.AI_RATE_LIMIT_WINDOW_MS, 60 * 1000),
    aiRateLimitMaxRequests: num(source.AI_RATE_LIMIT_MAX_REQUESTS, 20),

    // Per-provider defaults: strict CPU defaults on Ollama, generous defaults on Gemini/OpenAI; explicit env overrides both
    llmProvider,
    llmModel:
      source.LLM_MODEL ||
      (llmProvider === 'gemini'
        ? 'gemini-2.0-flash'
        : llmProvider === 'openai'
          ? 'gpt-4o-mini'
          : 'qwen2.5:7b-instruct'),
    llmTemperature: num(source.LLM_TEMPERATURE, 0.3),
    llmMaxTokens: num(source.LLM_MAX_TOKENS, isCloudProvider ? 500 : 260),
    llmChatMaxTokens: num(source.LLM_CHAT_MAX_TOKENS, isCloudProvider ? 500 : 260),
    llmTeachBackMaxTokens: num(source.LLM_TEACHBACK_MAX_TOKENS, isCloudProvider ? 200 : 85),
    llmEvalMaxTokens: num(source.LLM_EVAL_MAX_TOKENS, isCloudProvider ? 600 : 240),
    llmMistakeMaxTokens: num(source.LLM_MISTAKE_MAX_TOKENS, isCloudProvider ? 240 : 120),
    llmTimeoutMs: num(source.LLM_TIMEOUT_MS, isCloudProvider ? 45000 : 120000),
    llmMistakeTimeoutMs: num(source.LLM_MISTAKE_TIMEOUT_MS, isCloudProvider ? 8000 : 6000),
    llmMaxRetries: num(source.LLM_MAX_RETRIES, 1),
    ollamaNumCtx: isCloudProvider ? undefined : num(source.OLLAMA_NUM_CTX, 1024),
    ollamaKeepAlive: source.OLLAMA_KEEP_ALIVE || '30m',

    ollamaBaseUrl: (source.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, ''),
    geminiApiKey: source.GEMINI_API_KEY || '',
    geminiBaseUrl: (
      source.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta'
    ).replace(/\/+$/, ''),
    openaiApiKey: source.OPENAI_API_KEY || '',
    openaiBaseUrl: (source.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),

    embeddingProvider: (
      (source.EMBEDDING_PROVIDER || 'local').toLowerCase() as EmbeddingProviderName
    ),
    embeddingModel: source.EMBEDDING_MODEL || 'anviksha-lexical-384',
    embeddingDimensions: num(source.EMBEDDING_DIMENSIONS, 384),
    ragTopK: Math.max(1, num(source.RAG_TOP_K, isCloudProvider ? 4 : 2)),
    ragChunkMaxChars: num(source.RAG_CHUNK_MAX_CHARS, isCloudProvider ? 600 : 200),
    ragMinSimilarity: num(source.RAG_MIN_SIMILARITY, 0.12),
    ragCacheTtlMs: num(source.RAG_CACHE_TTL_MS, 60000),
    chatHistoryTurns: num(source.CHAT_HISTORY_TURNS, isCloudProvider ? 6 : 4),
    agentMaxToolRounds: Math.min(2, Math.max(1, num(source.AGENT_MAX_TOOL_ROUNDS, 1))),
    mistakeLlmMaxItems: Math.max(0, num(source.MISTAKE_LLM_MAX_ITEMS, isCloudProvider ? 3 : 1)),

    conversationRetentionDays: num(source.CONVERSATION_RETENTION_DAYS, 90),
    maxAttachmentBytes: num(source.MAX_ATTACHMENT_BYTES, 5 * 1024 * 1024),
    logLevel: source.LOG_LEVEL || 'info',
  };
}

export const env = resolveEnvConfig();

if (env.isProd && (!env.jwtSecret || env.jwtSecret.length < 32)) {
  throw new Error('Production startup aborted: JWT_SECRET must be at least 32 characters long.');
}
