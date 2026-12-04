import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ServiceUnavailableError } from '../utils/errors.js';

/**
 * Deterministic normalized 384-d semantic + character n-gram hashing vector.
 * Captures both word-level semantics, Kannada/Devanagari Unicode tokens, and morphological stems
 * so pgvector cosine similarity works locally offline without paid external embedding keys.
 */
export function buildLocalDeterministicEmbedding(text: string, dims = env.embeddingDimensions): number[] {
  const vec = new Float64Array(dims);
  const clean = text.toLowerCase().trim();
  if (!clean) {
    vec[0] = 1;
    return Array.from(vec);
  }

  const hashToIdx = (token: string, salt: number): number => {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < token.length; i++) {
      h ^= token.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % dims;
  };

  const signBit = (token: string, salt: number): number => {
    let h = 0x811c9dc5 ^ (salt * 31);
    for (let i = 0; i < token.length; i++) {
      h ^= token.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h & 1) === 0 ? 1 : -1;
  };

  const words = clean.split(/[\s,.;:!?()[\]{}"'\/\\|+-]+/).filter((w) => w.length >= 2);
  for (const w of words) {
    const idx1 = hashToIdx(w, 11);
    const idx2 = hashToIdx(w, 97);
    vec[idx1] += 2.2 * signBit(w, 13);
    vec[idx2] += 1.4 * signBit(w, 71);

    // Subword trigrams help match inflections & compound terms cleanly
    if (w.length >= 4) {
      for (let i = 0; i <= w.length - 3; i++) {
        const tri = w.slice(i, i + 3);
        vec[hashToIdx(tri, 211)] += 0.65 * signBit(tri, 307);
      }
    }
  }

  // Word bigrams capture topical phrases ("linear equation", "newton's law", "ohm's law")
  for (let i = 0; i < words.length - 1; i++) {
    const bigram = `${words[i]}_${words[i + 1]}`;
    vec[hashToIdx(bigram, 503)] += 1.8 * signBit(bigram, 601);
  }

  let normSq = 0;
  for (let i = 0; i < dims; i++) normSq += vec[i] * vec[i];
  const norm = Math.sqrt(normSq) || 1;
  const normalized = new Array<number>(dims);
  for (let i = 0; i < dims; i++) {
    normalized[i] = Number((vec[i] / norm).toFixed(6));
  }
  return normalized;
}

function projectToTargetDims(vec: number[], targetDims: number): number[] {
  if (vec.length === targetDims) return vec;
  const out = new Array<number>(targetDims).fill(0);
  for (let i = 0; i < vec.length; i++) {
    out[i % targetDims] += vec[i];
  }
  const norm = Math.sqrt(out.reduce((s, v) => s + v * v, 0)) || 1;
  return out.map((v) => Number((v / norm).toFixed(6)));
}

const embeddingCache = new Map<
  string,
  { value: { vector: number[]; model: string; dimensions: number }; expiresAt: number }
>();

export async function generateEmbedding(text: string): Promise<{
  vector: number[];
  model: string;
  dimensions: number;
}> {
  const provider = env.embeddingProvider;
  const targetDims = env.embeddingDimensions;
  const cacheKey = `${provider}:${targetDims}:${text.slice(0, 300)}`;
  const cached = embeddingCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const cacheAndReturn = (value: { vector: number[]; model: string; dimensions: number }) => {
    if (embeddingCache.size >= 250) {
      const oldest = embeddingCache.keys().next().value;
      if (oldest) embeddingCache.delete(oldest);
    }
    embeddingCache.set(cacheKey, { value, expiresAt: Date.now() + env.ragCacheTtlMs });
    return value;
  };

  if (provider === 'ollama') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const resp = await fetch(`${env.ollamaBaseUrl}/api/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.embeddingModel || env.llmModel,
          keep_alive: env.ollamaKeepAlive,
          input: text,
        }),
        signal: controller.signal,
      });
      if (!resp.ok) {
        throw new Error(`Ollama embed returned HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { embeddings?: number[][] };
      const raw = data.embeddings?.[0];
      if (!raw || raw.length === 0) throw new Error('Empty Ollama embedding vector');
      const vector = projectToTargetDims(raw, targetDims);
      return cacheAndReturn({ vector, model: env.embeddingModel || env.llmModel, dimensions: targetDims });
    } catch (err) {
      logger.warn('Ollama embedding failed; falling back to deterministic 384-d vector', {
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      clearTimeout(timer);
    }
  } else if (provider === 'openai' && env.openaiApiKey) {
    const resp = await fetch(`${env.openaiBaseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: env.embeddingModel || 'text-embedding-3-small',
        input: text,
      }),
    });
    if (!resp.ok) {
      throw new ServiceUnavailableError(`OpenAI embeddings error (${resp.status})`);
    }
    const data = (await resp.json()) as { data?: { embedding: number[] }[] };
    const raw = data.data?.[0]?.embedding;
    if (!raw) throw new ServiceUnavailableError('Missing OpenAI embedding payload');
    return cacheAndReturn({
      vector: projectToTargetDims(raw, targetDims),
      model: env.embeddingModel || 'text-embedding-3-small',
      dimensions: targetDims,
    });
  } else if (provider === 'gemini' && env.geminiApiKey) {
    const modelName = env.embeddingModel || 'text-embedding-004';
    const resp = await fetch(
      `${env.geminiBaseUrl}/models/${modelName}:embedContent?key=${encodeURIComponent(env.geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: { parts: [{ text }] } }),
      }
    );
    if (!resp.ok) {
      throw new ServiceUnavailableError(`Gemini embeddings error (${resp.status})`);
    }
    const data = (await resp.json()) as { embedding?: { values: number[] } };
    const raw = data.embedding?.values;
    if (!raw) throw new ServiceUnavailableError('Missing Gemini embedding payload');
    return cacheAndReturn({
      vector: projectToTargetDims(raw, targetDims),
      model: modelName,
      dimensions: targetDims,
    });
  }

  return cacheAndReturn({
    vector: buildLocalDeterministicEmbedding(text, targetDims),
    model: 'anviksha-lexical-384',
    dimensions: targetDims,
  });
}

export function formatPgVectorLiteral(vec: number[]): string {
  return `[${vec.map((n) => (Number.isFinite(n) ? n : 0)).join(',')}]`;
}
