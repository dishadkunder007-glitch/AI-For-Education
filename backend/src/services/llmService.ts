import { env, LlmProviderName } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ServiceUnavailableError } from '../utils/errors.js';

export interface LlmToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
  toolCallId?: string;
  toolCalls?: LlmToolCall[];
}

export interface LlmCompletionResult {
  provider: LlmProviderName;
  model: string;
  content: string;
  toolCalls: LlmToolCall[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  latencyMs: number;
}

export interface LlmHealthStatus {
  available: boolean;
  provider: LlmProviderName;
  model: string;
  reason?: string;
}

export interface LlmProviderAdapter {
  readonly name: LlmProviderName;
  checkAvailability(): Promise<LlmHealthStatus>;
  generateChat(params: {
    messages: LlmMessage[];
    tools?: LlmToolDefinition[];
    temperature?: number;
    maxTokens?: number;
    numCtx?: number;
    timeoutMs?: number;
  }): Promise<LlmCompletionResult>;
  generateChatStream?(
    params: {
      messages: LlmMessage[];
      tools?: LlmToolDefinition[];
      temperature?: number;
      maxTokens?: number;
      numCtx?: number;
      timeoutMs?: number;
    },
    onToken: (delta: string) => void
  ): Promise<LlmCompletionResult>;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

class OllamaLlmAdapter implements LlmProviderAdapter {
  public readonly name: LlmProviderName = 'ollama';

  async checkAvailability(): Promise<LlmHealthStatus> {
    try {
      const resp = await fetchWithTimeout(`${env.ollamaBaseUrl}/api/tags`, { method: 'GET' }, 4000);
      if (!resp.ok) {
        return {
          available: false,
          provider: 'ollama',
          model: env.llmModel,
          reason: `Ollama returned HTTP ${resp.status}`,
        };
      }
      const data = (await resp.json()) as { models?: { name: string }[] };
      const models = (data.models || []).map((m) => m.name);
      const hasModel = models.some((m) => m === env.llmModel || m.startsWith(`${env.llmModel}:`));
      if (!hasModel) {
        return {
          available: false,
          provider: 'ollama',
          model: env.llmModel,
          reason: `Model "${env.llmModel}" not found in Ollama (installed: ${models.join(', ') || 'none'})`,
        };
      }
      return { available: true, provider: 'ollama', model: env.llmModel };
    } catch (err) {
      return {
        available: false,
        provider: 'ollama',
        model: env.llmModel,
        reason: `Ollama daemon unreachable at ${env.ollamaBaseUrl} (${err instanceof Error ? err.message : String(err)})`,
      };
    }
  }

  async generateChat(params: {
    messages: LlmMessage[];
    tools?: LlmToolDefinition[];
    temperature?: number;
    maxTokens?: number;
    numCtx?: number;
    timeoutMs?: number;
  }): Promise<LlmCompletionResult> {
    const start = Date.now();
    const ollamaMessages = params.messages.map((m) => {
      if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: 'assistant',
          content: m.content || '',
          tool_calls: m.toolCalls.map((tc) => ({
            function: { name: tc.name, arguments: tc.arguments },
          })),
        };
      }
      if (m.role === 'tool') {
        return {
          role: 'tool',
          content: m.content,
        };
      }
      return { role: m.role, content: m.content };
    });

    const ollamaTools = params.tools?.map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));

    const timeoutMs = params.timeoutMs ?? env.llmTimeoutMs;
    const resp = await fetchWithTimeout(
      `${env.ollamaBaseUrl}/api/chat`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.llmModel,
          stream: false,
          keep_alive: env.ollamaKeepAlive,
          messages: ollamaMessages,
          ...(ollamaTools && ollamaTools.length > 0 ? { tools: ollamaTools } : {}),
          options: {
            temperature: params.temperature ?? env.llmTemperature,
            num_predict: params.maxTokens ?? env.llmMaxTokens,
            num_ctx: params.numCtx ?? env.ollamaNumCtx ?? 1024,
          },
        }),
      },
      timeoutMs
    );

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '');
      throw new ServiceUnavailableError(`Ollama chat failed (${resp.status}): ${errBody.slice(0, 200)}`);
    }

    const data = (await resp.json()) as {
      model?: string;
      message?: {
        content?: string;
        tool_calls?: { function?: { name: string; arguments: Record<string, unknown> } }[];
      };
      prompt_eval_count?: number;
      eval_count?: number;
    };

    const toolCalls: LlmToolCall[] = (data.message?.tool_calls || [])
      .filter((tc) => tc.function?.name)
      .map((tc, idx) => ({
        id: `ollama-tc-${Date.now()}-${idx}`,
        name: tc.function!.name,
        arguments: tc.function!.arguments || {},
      }));

    const promptTokens = data.prompt_eval_count ?? 0;
    const completionTokens = data.eval_count ?? 0;

    return {
      provider: 'ollama',
      model: data.model || env.llmModel,
      content: data.message?.content || '',
      toolCalls,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      latencyMs: Date.now() - start,
    };
  }

  async generateChatStream(
    params: {
      messages: LlmMessage[];
      tools?: LlmToolDefinition[];
      temperature?: number;
      maxTokens?: number;
      numCtx?: number;
      timeoutMs?: number;
    },
    onToken: (delta: string) => void
  ): Promise<LlmCompletionResult> {
    const start = Date.now();
    const ollamaMessages = params.messages.map((m) => {
      if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: 'assistant',
          content: m.content || '',
          tool_calls: m.toolCalls.map((tc) => ({
            function: { name: tc.name, arguments: tc.arguments },
          })),
        };
      }
      if (m.role === 'tool') {
        return { role: 'tool', content: m.content };
      }
      return { role: m.role, content: m.content };
    });

    const timeoutMs = params.timeoutMs ?? env.llmTimeoutMs;
    const resp = await fetchWithTimeout(
      `${env.ollamaBaseUrl}/api/chat`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.llmModel,
          stream: true,
          keep_alive: env.ollamaKeepAlive,
          messages: ollamaMessages,
          options: {
            temperature: params.temperature ?? env.llmTemperature,
            num_predict: params.maxTokens ?? env.llmMaxTokens,
            num_ctx: params.numCtx ?? env.ollamaNumCtx ?? 1024,
          },
        }),
      },
      timeoutMs
    );

    if (!resp.ok || !resp.body) {
      const errBody = await resp.text().catch(() => '');
      throw new ServiceUnavailableError(`Ollama stream failed (${resp.status}): ${errBody.slice(0, 200)}`);
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let content = '';
    let modelName = env.llmModel;
    let promptTokens = 0;
    let completionTokens = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const chunk = JSON.parse(trimmed) as {
            model?: string;
            message?: { content?: string };
            done?: boolean;
            prompt_eval_count?: number;
            eval_count?: number;
          };
          if (chunk.model) modelName = chunk.model;
          const delta = chunk.message?.content;
          if (delta) {
            content += delta;
            onToken(delta);
          }
          if (chunk.done) {
            promptTokens = chunk.prompt_eval_count ?? promptTokens;
            completionTokens = chunk.eval_count ?? completionTokens;
          }
        } catch {
          // ignore partial NDJSON lines
        }
      }
    }

    return {
      provider: 'ollama',
      model: modelName,
      content,
      toolCalls: [],
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      latencyMs: Date.now() - start,
    };
  }
}

class GeminiLlmAdapter implements LlmProviderAdapter {
  public readonly name: LlmProviderName = 'gemini';

  async checkAvailability(): Promise<LlmHealthStatus> {
    if (!env.geminiApiKey) {
      return {
        available: false,
        provider: 'gemini',
        model: env.llmModel,
        reason: 'GEMINI_API_KEY is not configured in backend environment variables.',
      };
    }
    return { available: true, provider: 'gemini', model: env.llmModel };
  }

  async generateChat(params: {
    messages: LlmMessage[];
    tools?: LlmToolDefinition[];
    temperature?: number;
    maxTokens?: number;
  }): Promise<LlmCompletionResult> {
    if (!env.geminiApiKey) {
      throw new ServiceUnavailableError('GEMINI_API_KEY is not configured on backend server.');
    }
    const start = Date.now();
    const systemMsg = params.messages.find((m) => m.role === 'system')?.content || '';
    const contents = params.messages
      .filter((m) => m.role !== 'system')
      .map((m) => {
        if (m.role === 'tool') {
          return {
            role: 'user',
            parts: [{ text: `Tool "${m.name || 'tool'}" output:\n${m.content}` }],
          };
        }
        return {
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        };
      });

    const resp = await fetchWithTimeout(
      `${env.geminiBaseUrl}/models/${env.llmModel}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(systemMsg ? { systemInstruction: { parts: [{ text: systemMsg }] } } : {}),
          contents,
          ...(params.tools && params.tools.length > 0
            ? {
                tools: [
                  {
                    functionDeclarations: params.tools.map((t) => ({
                      name: t.name,
                      description: t.description,
                      parameters: t.parameters,
                    })),
                  },
                ],
              }
            : {}),
          generationConfig: {
            temperature: params.temperature ?? env.llmTemperature,
            maxOutputTokens: params.maxTokens ?? env.llmMaxTokens,
          },
        }),
      },
      env.llmTimeoutMs
    );

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      if (resp.status === 401 || resp.status === 403 || /API_KEY_INVALID/i.test(txt)) {
        throw new ServiceUnavailableError(
          `Invalid Gemini API key (HTTP ${resp.status}) — verify GEMINI_API_KEY in backend/.env.`
        );
      }
      throw new ServiceUnavailableError(`Gemini API failed (${resp.status}): ${txt.slice(0, 200)}`);
    }

    const data = (await resp.json()) as {
      candidates?: {
        content?: {
          parts?: { text?: string; functionCall?: { name: string; args?: Record<string, unknown> } }[];
        };
      }[];
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };

    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts
      .filter((p) => typeof p.text === 'string')
      .map((p) => p.text)
      .join('\n')
      .trim();

    const toolCalls: LlmToolCall[] = parts
      .filter((p) => p.functionCall)
      .map((p, idx) => ({
        id: `gemini-tc-${Date.now()}-${idx}`,
        name: p.functionCall!.name,
        arguments: p.functionCall!.args || {},
      }));

    return {
      provider: 'gemini',
      model: env.llmModel,
      content: text,
      toolCalls,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount ?? 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
        totalTokens: data.usageMetadata?.totalTokenCount ?? 0,
      },
      latencyMs: Date.now() - start,
    };
  }
}

class OpenAiLlmAdapter implements LlmProviderAdapter {
  public readonly name: LlmProviderName = 'openai';

  async checkAvailability(): Promise<LlmHealthStatus> {
    if (!env.openaiApiKey) {
      return {
        available: false,
        provider: 'openai',
        model: env.llmModel,
        reason: 'OPENAI_API_KEY is not configured in backend environment variables.',
      };
    }
    return { available: true, provider: 'openai', model: env.llmModel };
  }

  async generateChat(params: {
    messages: LlmMessage[];
    tools?: LlmToolDefinition[];
    temperature?: number;
    maxTokens?: number;
  }): Promise<LlmCompletionResult> {
    if (!env.openaiApiKey) {
      throw new ServiceUnavailableError('OPENAI_API_KEY is not configured on backend server.');
    }
    const start = Date.now();
    const formattedMsgs = params.messages.map((m) => {
      if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
        return {
          role: 'assistant',
          content: m.content || null,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
          })),
        };
      }
      if (m.role === 'tool') {
        return {
          role: 'tool',
          tool_call_id: m.toolCallId,
          content: m.content,
        };
      }
      return { role: m.role, content: m.content };
    });

    const resp = await fetchWithTimeout(
      `${env.openaiBaseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: env.llmModel,
          messages: formattedMsgs,
          ...(params.tools && params.tools.length > 0
            ? {
                tools: params.tools.map((t) => ({
                  type: 'function',
                  function: {
                    name: t.name,
                    description: t.description,
                    parameters: t.parameters,
                  },
                })),
              }
            : {}),
          temperature: params.temperature ?? env.llmTemperature,
          max_tokens: params.maxTokens ?? env.llmMaxTokens,
        }),
      },
      env.llmTimeoutMs
    );

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      if (resp.status === 401 || resp.status === 403 || /incorrect api key|invalid_api_key/i.test(txt)) {
        throw new ServiceUnavailableError(
          `Invalid OpenAI API key (HTTP ${resp.status}) — verify OPENAI_API_KEY in backend/.env.`
        );
      }
      throw new ServiceUnavailableError(`OpenAI API failed (${resp.status}): ${txt.slice(0, 200)}`);
    }

    const data = (await resp.json()) as {
      model?: string;
      choices?: {
        message?: {
          content?: string | null;
          tool_calls?: { id: string; function: { name: string; arguments: string } }[];
        };
      }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    const msg = data.choices?.[0]?.message;
    const toolCalls: LlmToolCall[] = (msg?.tool_calls || []).map((tc) => {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function.arguments || '{}');
      } catch {
        args = {};
      }
      return { id: tc.id, name: tc.function.name, arguments: args };
    });

    return {
      provider: 'openai',
      model: data.model || env.llmModel,
      content: msg?.content || '',
      toolCalls,
      usage: {
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
        totalTokens: data.usage?.total_tokens ?? 0,
      },
      latencyMs: Date.now() - start,
    };
  }
}

function getProviderAdapter(providerName: LlmProviderName = env.llmProvider): LlmProviderAdapter {
  switch (providerName) {
    case 'gemini':
      return new GeminiLlmAdapter();
    case 'openai':
      return new OpenAiLlmAdapter();
    case 'ollama':
    default:
      return new OllamaLlmAdapter();
  }
}

export async function checkLlmAvailability(): Promise<LlmHealthStatus> {
  return getProviderAdapter().checkAvailability();
}

const llmTelemetry = {
  lastSuccessAt: null as string | null,
  lastSuccessMs: 0,
  lastFailureAt: null as string | null,
  lastFailureMs: 0,
  lastFailureReason: null as string | null,
  recentLatenciesMs: [] as number[],
};

export function recordLlmSuccess(latencyMs: number): void {
  llmTelemetry.lastSuccessAt = new Date().toISOString();
  llmTelemetry.lastSuccessMs = Date.now();
  llmTelemetry.recentLatenciesMs.push(Math.max(1, Math.round(latencyMs)));
  if (llmTelemetry.recentLatenciesMs.length > 10) {
    llmTelemetry.recentLatenciesMs.shift();
  }
}

export function recordLlmFailure(reason: string): void {
  llmTelemetry.lastFailureAt = new Date().toISOString();
  llmTelemetry.lastFailureMs = Date.now();
  llmTelemetry.lastFailureReason = reason.slice(0, 160);
}

export function resetLlmTelemetryForTests(): void {
  llmTelemetry.lastSuccessAt = null;
  llmTelemetry.lastSuccessMs = 0;
  llmTelemetry.lastFailureAt = null;
  llmTelemetry.lastFailureMs = 0;
  llmTelemetry.lastFailureReason = null;
  llmTelemetry.recentLatenciesMs = [];
}

export async function getLlmHealthSnapshot(probe = true): Promise<
  LlmHealthStatus & {
    respondedRecently: boolean;
    typicalLatencyMs: number | null;
    slow: boolean;
    lastSuccessAt: string | null;
    lastFailureAt: string | null;
  }
> {
  const status = probe
    ? await checkLlmAvailability()
    : {
        available:
          llmTelemetry.lastSuccessMs > 0 && llmTelemetry.lastSuccessMs >= llmTelemetry.lastFailureMs,
        provider: env.llmProvider,
        model: env.llmModel,
        reason: llmTelemetry.lastFailureReason || undefined,
      };

  const count = llmTelemetry.recentLatenciesMs.length;
  const typicalLatencyMs =
    count > 0
      ? Math.round(llmTelemetry.recentLatenciesMs.reduce((a, b) => a + b, 0) / count)
      : null;

  const fiveMinAgo = Date.now() - 5 * 60 * 1000;
  const respondedRecently =
    llmTelemetry.lastSuccessMs >= fiveMinAgo &&
    llmTelemetry.lastSuccessMs >= llmTelemetry.lastFailureMs;

  const recentFailure =
    llmTelemetry.lastFailureMs >= fiveMinAgo &&
    llmTelemetry.lastFailureMs > llmTelemetry.lastSuccessMs;

  const recentAuthFailure =
    recentFailure &&
    Boolean(
      llmTelemetry.lastFailureReason &&
        /(Invalid .* API key|HTTP 401|HTTP 403|API_KEY_INVALID)/i.test(
          llmTelemetry.lastFailureReason
        )
    );

  const effectiveStatus = recentAuthFailure
    ? {
        ...status,
        available: false,
        reason: llmTelemetry.lastFailureReason || status.reason,
      }
    : status;

  const slow =
    !effectiveStatus.available ||
    recentFailure ||
    (typicalLatencyMs !== null && typicalLatencyMs >= 18000);

  return {
    ...effectiveStatus,
    respondedRecently,
    typicalLatencyMs,
    slow,
    lastSuccessAt: llmTelemetry.lastSuccessAt,
    lastFailureAt: llmTelemetry.lastFailureAt,
    reason:
      effectiveStatus.reason ||
      (recentFailure ? llmTelemetry.lastFailureReason || undefined : undefined),
  };
}

export async function invokeLlmWithRetry(params: {
  messages: LlmMessage[];
  tools?: LlmToolDefinition[];
  temperature?: number;
  maxTokens?: number;
  numCtx?: number;
  timeoutMs?: number;
}): Promise<LlmCompletionResult> {
  const adapter = getProviderAdapter();
  let lastError: unknown;

  for (let attempt = 0; attempt <= env.llmMaxRetries; attempt++) {
    try {
      const res = await adapter.generateChat(params);
      recordLlmSuccess(res.latencyMs);
      return res;
    } catch (err) {
      lastError = err;
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const msg = isTimeout ? 'Request timed out' : err instanceof Error ? err.message : String(err);
      recordLlmFailure(msg);
      logger.warn('LLM invocation attempt failed', {
        provider: adapter.name,
        model: env.llmModel,
        attempt: attempt + 1,
        error: msg,
      });
      if (isTimeout) {
        throw new ServiceUnavailableError(
          'AI model timed out while thinking on CPU. Please try a shorter question or retry.'
        );
      }
      if (attempt < env.llmMaxRetries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }

  if (lastError instanceof ServiceUnavailableError) {
    throw lastError;
  }
  throw new ServiceUnavailableError(
    `LLM service (${adapter.name} / ${env.llmModel}) is unavailable: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

export async function streamLlmChat(
  params: {
    messages: LlmMessage[];
    temperature?: number;
    maxTokens?: number;
    numCtx?: number;
    timeoutMs?: number;
  },
  onToken: (delta: string) => void
): Promise<LlmCompletionResult> {
  const adapter = getProviderAdapter();
  if (adapter.generateChatStream) {
    try {
      const res = await adapter.generateChatStream(params, onToken);
      recordLlmSuccess(res.latencyMs);
      return res;
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const msg = isTimeout ? 'Request timed out' : err instanceof Error ? err.message : String(err);
      recordLlmFailure(msg);
      if (isTimeout) {
        throw new ServiceUnavailableError(
          'AI model timed out while thinking on CPU. Please try a shorter prompt.'
        );
      }
      if (err instanceof ServiceUnavailableError) throw err;
      throw new ServiceUnavailableError(
        `LLM streaming failed (${adapter.name} / ${env.llmModel}): ${msg}`
      );
    }
  }

  const res = await invokeLlmWithRetry(params);
  if (res.content) onToken(res.content);
  return res;
}
