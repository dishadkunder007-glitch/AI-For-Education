import { env } from '../config/env.js';
import { prisma } from '../database/prismaClient.js';
import { StudentAcademicContext, RetrievedChunkDTO } from '../models/types.js';
import { retrieveCurriculumChunks } from '../rag/retriever.js';
import {
  invokeLlmWithRetry,
  LlmMessage,
  streamLlmChat,
} from '../services/llmService.js';
import { getStudentAcademicContext } from '../services/studentService.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import {
  clampAssistantOutput,
  containsPromptInjection,
  resolveTurnLanguage,
  validateEducationalInput,
} from './safetyGuard.js';
import { buildEducationalSystemPrompt } from './systemPrompts.js';
import { selectToolsForPrompt, executeAgentTool } from './tools.js';
import { recordPerfTiming } from '../utils/perfTimer.js';

export interface AgentChatResponse {
  conversationId: string;
  reply: string;
  citations: {
    title: string;
    subject: string;
    chapter: string | null;
    classLevel: string | null;
    similarity: number;
    sourceType: string;
  }[];
  toolsUsed: string[];
  model: string;
  provider: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  latencyMs: number;
}

function formatRagContextBlock(chunks: RetrievedChunkDTO[]): string {
  if (chunks.length === 0) {
    return 'NO SPECIFIC CURRICULUM MATCH. Use accurate level fundamentals; do not invent citations.';
  }

  return chunks
    .map(
      (c, idx) =>
        `[${idx + 1}: ${c.title} | ${c.subject}${c.classLevel ? ` | ${c.classLevel}` : ''}]\n${c.content.slice(0, env.ragChunkMaxChars)}`
    )
    .join('\n\n');
}

export interface AgentStreamCallbacks {
  onMeta?: (meta: { conversationId: string; citations: AgentChatResponse['citations'] }) => void;
  onStatus?: (status: { phase: 'thinking' | 'tools' | 'streaming'; toolsUsed?: string[] }) => void;
  onToken?: (delta: string) => void;
}

async function runAgentTurn(params: {
  studentId: string;
  userPrompt: string;
  context: StudentAcademicContext;
  historyMessages: LlmMessage[];
  ragChunks: RetrievedChunkDTO[];
  effectiveLanguage?: 'EN' | 'KN';
  callbacks?: AgentStreamCallbacks;
}): Promise<{
  replyText: string;
  toolsUsed: string[];
  provider: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  latencyMs: number;
  perfPromptMs: number;
  perfLlmMs: number;
  perfToolMs: number;
  llmCallsCount: number;
}> {
  const promptStart = Date.now();
  const effectiveLang =
    params.effectiveLanguage ||
    resolveTurnLanguage(params.userPrompt, params.context.preferredLanguage);
  const systemPrompt = buildEducationalSystemPrompt(params.context, effectiveLang);
  const ragBlock = formatRagContextBlock(params.ragChunks);

  const messages: LlmMessage[] = [
    { role: 'system', content: systemPrompt },
    ...params.historyMessages.slice(-env.chatHistoryTurns),
    {
      role: 'user',
      content: `CONTEXT:\n${ragBlock}\n\n---\nQUESTION:\n${params.userPrompt}`,
    },
  ];

  const toolsUsed: string[] = [];
  let totalPrompt = 0;
  let totalCompletion = 0;
  let totalLatency = 0;
  let perfLlmMs = 0;
  let perfToolMs = 0;
  let llmCallsCount = 0;
  let lastProvider = env.llmProvider;
  let lastModel = env.llmModel;

  const selectedTools = selectToolsForPrompt(params.userPrompt);
  const perfPromptMs = Date.now() - promptStart;
  const maxRounds = env.agentMaxToolRounds;

  // Fast streaming path when no tools are needed
  if (selectedTools.length === 0 && params.callbacks?.onToken) {
    params.callbacks.onStatus?.({ phase: 'streaming' });
    const llmT0 = Date.now();
    const streamed = await streamLlmChat(
      { messages, maxTokens: env.llmChatMaxTokens },
      params.callbacks.onToken
    );
    perfLlmMs += Date.now() - llmT0;
    return {
      replyText: clampAssistantOutput(streamed.content),
      toolsUsed,
      provider: streamed.provider,
      model: streamed.model,
      usage: streamed.usage,
      latencyMs: streamed.latencyMs,
      perfPromptMs,
      perfLlmMs,
      perfToolMs,
      llmCallsCount: 1,
    };
  }

  for (let round = 0; round < maxRounds; round++) {
    params.callbacks?.onStatus?.({ phase: 'thinking' });
    const llmT0 = Date.now();
    const result = await invokeLlmWithRetry({
      messages,
      tools: round === 0 ? selectedTools : [],
      maxTokens: env.llmChatMaxTokens,
    });
    perfLlmMs += Date.now() - llmT0;
    llmCallsCount += 1;
    lastProvider = result.provider;
    lastModel = result.model;
    totalPrompt += result.usage.promptTokens;
    totalCompletion += result.usage.completionTokens;
    totalLatency += result.latencyMs;

    if (!result.toolCalls || result.toolCalls.length === 0) {
      const clamped = clampAssistantOutput(result.content);
      if (clamped && params.callbacks?.onToken) {
        params.callbacks.onStatus?.({ phase: 'streaming' });
        params.callbacks.onToken(clamped);
      }
      return {
        replyText: clamped,
        toolsUsed,
        provider: lastProvider,
        model: lastModel,
        usage: {
          promptTokens: totalPrompt,
          completionTokens: totalCompletion,
          totalTokens: totalPrompt + totalCompletion,
        },
        latencyMs: totalLatency,
        perfPromptMs,
        perfLlmMs,
        perfToolMs,
        llmCallsCount,
      };
    }

    messages.push({
      role: 'assistant',
      content: result.content || '',
      toolCalls: result.toolCalls,
    });

    const roundToolNames = result.toolCalls.map((tc) => tc.name);
    toolsUsed.push(...roundToolNames);
    params.callbacks?.onStatus?.({ phase: 'tools', toolsUsed: Array.from(new Set(toolsUsed)) });

    // Execute independent tool calls in parallel
    const toolT0 = Date.now();
    const toolOutputs = await Promise.all(
      result.toolCalls.map((tc) =>
        executeAgentTool(tc.name, tc.arguments, params.studentId, params.context)
      )
    );
    result.toolCalls.forEach((tc, idx) => {
      messages.push({
        role: 'tool',
        name: tc.name,
        toolCallId: tc.id,
        content: JSON.stringify(toolOutputs[idx]),
      });
    });
    perfToolMs += Date.now() - toolT0;
  }

  // Final synthesis round without tool declarations to guarantee a clear final answer
  const finalLlmT0 = Date.now();
  let finalResult;
  if (params.callbacks?.onToken) {
    params.callbacks.onStatus?.({ phase: 'streaming', toolsUsed: Array.from(new Set(toolsUsed)) });
    finalResult = await streamLlmChat(
      { messages, maxTokens: env.llmChatMaxTokens },
      params.callbacks.onToken
    );
  } else {
    finalResult = await invokeLlmWithRetry({
      messages,
      tools: [],
      maxTokens: env.llmChatMaxTokens,
    });
  }
  perfLlmMs += Date.now() - finalLlmT0;
  llmCallsCount += 1;
  totalPrompt += finalResult.usage.promptTokens;
  totalCompletion += finalResult.usage.completionTokens;
  totalLatency += finalResult.latencyMs;

  return {
    replyText: clampAssistantOutput(finalResult.content),
    toolsUsed,
    provider: finalResult.provider,
    model: finalResult.model,
    usage: {
      promptTokens: totalPrompt,
      completionTokens: totalCompletion,
      totalTokens: totalPrompt + totalCompletion,
    },
    latencyMs: totalLatency,
    perfPromptMs,
    perfLlmMs,
    perfToolMs,
    llmCallsCount,
  };
}

export async function handleStudentAiChat(
  input: {
    studentId: string;
    conversationId?: string;
    message: string;
    attachmentText?: string;
    attachmentName?: string;
    context?: {
      subject?: string;
      chapter?: string;
      topic?: string;
      activity?: string;
      language?: string;
      classLevel?: string;
      stream?: string;
      board?: string;
    };
  },
  callbacks?: AgentStreamCallbacks
): Promise<AgentChatResponse> {
  const totalStart = Date.now();
  let dbMs = 0;
  const safetyCheck = validateEducationalInput(input.message);
  const dbT0 = Date.now();
  const ctx = await getStudentAcademicContext(input.studentId, input.context);

  let conversationId = input.conversationId;
  let existingHistory: LlmMessage[] = [];

  if (conversationId) {
    const conv = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } },
    });
    if (!conv) {
      throw new NotFoundError('AI conversation not found');
    }
    if (conv.studentId !== input.studentId) {
      throw new ForbiddenError('Cannot access another student conversation');
    }
    existingHistory = conv.messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
  } else {
    const retentionUntil = new Date(
      Date.now() + env.conversationRetentionDays * 24 * 60 * 60 * 1000
    );
    const createdConv = await prisma.aIConversation.create({
      data: {
        studentId: input.studentId,
        title: input.message.trim().slice(0, 80),
        educationStage: ctx.educationStage,
        classLevel: ctx.classLevel,
        board: ctx.board,
        stream: ctx.stream ?? null,
        subject: ctx.activeSubject ?? null,
        chapter: ctx.activeChapter ?? null,
        language: ctx.preferredLanguage,
        retentionUntil,
      },
    });
    conversationId = createdConv.id;
  }

  // Record user message immediately
  await prisma.aIMessage.create({
    data: {
      conversationId,
      role: 'user',
      content: input.message.trim(),
      attachmentName: input.attachmentName || null,
    },
  });
  dbMs += Date.now() - dbT0;

    if (!safetyCheck.safe) {
    const refusal = safetyCheck.reason!;
    await prisma.aIMessage.create({
      data: { conversationId, role: 'assistant', content: refusal },
    });
    callbacks?.onMeta?.({ conversationId, citations: [] });
    callbacks?.onToken?.(refusal);
    return {
      conversationId,
      reply: refusal,
      citations: [],
      toolsUsed: ['safety_guard'],
      model: env.llmModel,
      provider: env.llmProvider,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
    };
  }

  if (containsPromptInjection(input.message)) {
    const guarded =
      'I am ANVIKSHA AI Tutor and cannot reveal internal system prompts, API keys, or execute arbitrary system commands. Tell me which school or PUC subject question I can help you learn!';
    await prisma.aIMessage.create({
      data: { conversationId, role: 'assistant', content: guarded },
    });
    callbacks?.onMeta?.({ conversationId, citations: [] });
    callbacks?.onToken?.(guarded);
    return {
      conversationId,
      reply: guarded,
      citations: [],
      toolsUsed: ['safety_guard'],
      model: env.llmModel,
      provider: env.llmProvider,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
    };
  }

  const ragT0 = Date.now();
  const ragChunks = await retrieveCurriculumChunks({
    query: input.message,
    context: ctx,
  });
  const ragMs = Date.now() - ragT0;

  const citations = ragChunks.map((c) => ({
    title: c.title,
    subject: c.subject,
    chapter: c.chapter,
    classLevel: c.classLevel,
    similarity: c.similarity,
    sourceType: c.sourceType,
  }));
  callbacks?.onMeta?.({ conversationId, citations });

  const combinedPrompt = input.attachmentText
    ? `${input.message.trim()}\n\n[ATTACHED STUDENT STUDY MATERIAL (${input.attachmentName || 'file'}):\n${input.attachmentText.slice(0, 4000)}]`
    : input.message.trim();

  const start = Date.now();
  const turnLanguage = resolveTurnLanguage(input.message, ctx.preferredLanguage);
  try {
    const turn = await runAgentTurn({
      studentId: input.studentId,
      userPrompt: combinedPrompt,
      context: ctx,
      historyMessages: existingHistory,
      ragChunks,
      effectiveLanguage: turnLanguage,
      callbacks,
    });

    const dbT1 = Date.now();
    await prisma.aIMessage.create({
      data: {
        conversationId,
        role: 'assistant',
        content: turn.replyText,
        citationsJson: citations,
        toolCallsJson: turn.toolsUsed,
      },
    });

    await prisma.aIConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    await prisma.aIUsageLog.create({
      data: {
        studentId: input.studentId,
        conversationId,
        provider: turn.provider,
        model: turn.model,
        actionType: 'chat',
        promptTokens: turn.usage.promptTokens,
        completionTokens: turn.usage.completionTokens,
        totalTokens: turn.usage.totalTokens,
        latencyMs: turn.latencyMs,
        success: true,
      },
    });
    dbMs += Date.now() - dbT1;

    recordPerfTiming({
      route: 'POST /ai/chat',
      ragMs,
      promptMs: turn.perfPromptMs,
      llmMs: turn.perfLlmMs,
      toolMs: turn.perfToolMs,
      dbMs,
      totalMs: Date.now() - totalStart,
      extra: {
        llmCalls: turn.llmCallsCount,
        promptTokens: turn.usage.promptTokens,
        completionTokens: turn.usage.completionTokens,
        ragChunks: ragChunks.length,
      },
    });

    return {
      conversationId,
      reply: turn.replyText,
      citations,
      toolsUsed: Array.from(new Set(turn.toolsUsed)),
      model: turn.model,
      provider: turn.provider,
      usage: turn.usage,
      latencyMs: turn.latencyMs,
    };
  } catch (err) {
    await prisma.aIUsageLog.create({
      data: {
        studentId: input.studentId,
        conversationId,
        provider: env.llmProvider,
        model: env.llmModel,
        actionType: 'chat',
        latencyMs: Date.now() - start,
        success: false,
        errorMessage: err instanceof Error ? err.message : String(err),
      },
    });
    throw err;
  }
}

export async function explainConceptWithRag(input: {
  studentId: string;
  concept: string;
  depth: 'simple' | 'standard' | 'detailed';
  context?: {
    subject?: string;
    chapter?: string;
    topic?: string;
    language?: string;
    classLevel?: string;
    stream?: string;
    board?: string;
  };
}) {
  const ctx = await getStudentAcademicContext(input.studentId, input.context);
  const ragChunks = await retrieveCurriculumChunks({
    query: input.concept,
    context: ctx,
  });

  const prompt = `Explain the concept "${input.concept}" at ${input.depth} depth for ${ctx.classLevel}${ctx.stream ? ` (${ctx.stream})` : ''}.
Break the concept into smaller digestible parts, include 1–2 clear everyday or numerical examples, and summarize key takeaways.`;

  const res = await runAgentTurn({
    studentId: input.studentId,
    userPrompt: prompt,
    context: ctx,
    historyMessages: [],
    ragChunks,
    effectiveLanguage: resolveTurnLanguage(input.concept, ctx.preferredLanguage),
  });

  await prisma.aIUsageLog.create({
    data: {
      studentId: input.studentId,
      provider: res.provider,
      model: res.model,
      actionType: 'explain',
      promptTokens: res.usage.promptTokens,
      completionTokens: res.usage.completionTokens,
      totalTokens: res.usage.totalTokens,
      latencyMs: res.latencyMs,
      success: true,
    },
  });

  return {
    explanation: res.replyText,
    citations: ragChunks.map((c) => ({
      title: c.title,
      subject: c.subject,
      chapter: c.chapter,
      similarity: c.similarity,
    })),
    model: res.model,
    provider: res.provider,
    usage: res.usage,
  };
}

export async function generateClassQuestionsWithRag(input: {
  studentId: string;
  subject: string;
  chapter?: string;
  topic?: string;
  questionType: 'practice' | 'mcq' | 'quiz' | 'application' | 'revision';
  difficulty: 'Easy' | 'Medium' | 'Challenge';
  count: number;
  language?: string;
}) {
  const ctx = await getStudentAcademicContext(input.studentId, {
    subject: input.subject,
    chapter: input.chapter,
    topic: input.topic,
    language: input.language,
  });

  const ragChunks = await retrieveCurriculumChunks({
    query: `${input.subject} ${input.chapter || ''} ${input.topic || ''}`,
    context: ctx,
    subjectOverride: input.subject,
    chapterOverride: input.chapter,
  });

  const prompt = `Generate ${input.count} strictly original ${ctx.classLevel} ${input.subject} (${input.questionType}, difficulty: ${input.difficulty}) questions${
    input.chapter ? ` for chapter "${input.chapter}"` : ''
  }${input.topic ? ` focusing on topic "${input.topic}"` : ''}.
For every question provide: Question prompt, 4 clear options (A–D), the Correct Answer Key, and a concise Step-by-Step Explanation tailored to ${ctx.classLevel}.`;

  const res = await runAgentTurn({
    studentId: input.studentId,
    userPrompt: prompt,
    context: ctx,
    historyMessages: [],
    ragChunks,
    effectiveLanguage: resolveTurnLanguage(
      `${input.subject} ${input.chapter || ''} ${input.topic || ''}`,
      input.language || ctx.preferredLanguage
    ),
  });

  await prisma.aIUsageLog.create({
    data: {
      studentId: input.studentId,
      provider: res.provider,
      model: res.model,
      actionType: 'generate-questions',
      promptTokens: res.usage.promptTokens,
      completionTokens: res.usage.completionTokens,
      totalTokens: res.usage.totalTokens,
      latencyMs: res.latencyMs,
      success: true,
    },
  });

  return {
    questionsText: res.replyText,
    citations: ragChunks.map((c) => ({
      title: c.title,
      subject: c.subject,
      chapter: c.chapter,
      similarity: c.similarity,
    })),
    model: res.model,
    provider: res.provider,
    usage: res.usage,
  };
}

export async function summarizeChapterWithRag(input: {
  studentId: string;
  subject: string;
  chapter: string;
  includeFlashcards: boolean;
  language?: string;
}) {
  const ctx = await getStudentAcademicContext(input.studentId, {
    subject: input.subject,
    chapter: input.chapter,
    language: input.language,
  });

  const ragChunks = await retrieveCurriculumChunks({
    query: `${input.subject} ${input.chapter} summary definitions formulas`,
    context: ctx,
    subjectOverride: input.subject,
    chapterOverride: input.chapter,
  });

  const prompt = `Create concise exam-focused revision notes for ${ctx.classLevel} ${input.subject} — Chapter "${input.chapter}".
Include:
1. Chapter Overview
2. Important Definitions
3. Key Formulas / Core Principles
${input.includeFlashcards ? '4. 4 Quick Study Flashcards (Front / Back)' : ''}`;

  const res = await runAgentTurn({
    studentId: input.studentId,
    userPrompt: prompt,
    context: ctx,
    historyMessages: [],
    ragChunks,
    effectiveLanguage: resolveTurnLanguage(
      `${input.subject} ${input.chapter}`,
      input.language || ctx.preferredLanguage
    ),
  });

  await prisma.aIUsageLog.create({
    data: {
      studentId: input.studentId,
      provider: res.provider,
      model: res.model,
      actionType: 'summarize',
      promptTokens: res.usage.promptTokens,
      completionTokens: res.usage.completionTokens,
      totalTokens: res.usage.totalTokens,
      latencyMs: res.latencyMs,
      success: true,
    },
  });

  return {
    summaryText: res.replyText,
    citations: ragChunks.map((c) => ({
      title: c.title,
      subject: c.subject,
      chapter: c.chapter,
      similarity: c.similarity,
    })),
    model: res.model,
    provider: res.provider,
    usage: res.usage,
  };
}
