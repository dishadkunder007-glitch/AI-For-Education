import {
  BoardType,
  CalendarEvent,
  ClassLevel,
  DailyProgressPoint,
  EducationCategory,
  PreferredLanguage,
  PucScienceCombo,
  PucStream,
  StudentProfile,
  StudyTask,
} from '../types';

export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:4000/api/v1'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'anviksha_access_token';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export class BackendUnavailableError extends Error {
  constructor(message = 'Unable to connect to ANVIKSHA backend server.') {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = true, headers, body, ...rest } = options;
  const reqHeaders = new Headers(headers || {});

  if (!(body instanceof FormData) && !reqHeaders.has('Content-Type')) {
    reqHeaders.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      reqHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: reqHeaders,
      body,
    });
  } catch {
    throw new BackendUnavailableError(
      `Cannot reach ANVIKSHA backend at ${API_BASE_URL}. Please ensure the backend server is running.`
    );
  }

  let json: { success?: boolean; data?: T; error?: { code?: string; message?: string } };
  try {
    json = await response.json();
  } catch {
    throw new ApiRequestError(
      `Unexpected response from backend (HTTP ${response.status})`,
      response.status
    );
  }

  if (!response.ok || json.success === false) {
    throw new ApiRequestError(
      json.error?.message || `Request failed with HTTP ${response.status}`,
      response.status,
      json.error?.code || 'API_ERROR'
    );
  }

  return json.data as T;
}

export interface SseStreamHandlers<TMeta = Record<string, unknown>, TDone = unknown> {
  onMeta?: (meta: TMeta) => void;
  onStatus?: (status: {
    phase?: string;
    stageKey?: string;
    label?: string;
    toolsUsed?: string[];
  }) => void;
  onToken?: (delta: string) => void;
  onDone?: (done: TDone) => void;
}

export async function streamSseRequest<TDone, TMeta = Record<string, unknown>>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
  handlers: SseStreamHandlers<TMeta, TDone> = {}
): Promise<TDone> {
  const { auth = true, headers, body, ...rest } = options;
  const reqHeaders = new Headers(headers || {});
  if (!(body instanceof FormData) && !reqHeaders.has('Content-Type')) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (auth) {
    const token = getAuthToken();
    if (token) reqHeaders.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers: reqHeaders, body });
  } catch {
    throw new BackendUnavailableError(
      `Cannot reach ANVIKSHA backend at ${API_BASE_URL}. Please ensure the backend server is running.`
    );
  }

  const ct = response.headers.get('content-type') || '';
  if (!response.ok || ct.includes('application/json') || !response.body) {
    const json = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      data?: TDone;
      error?: { code?: string; message?: string };
    };
    if (!response.ok || json.success === false) {
      throw new ApiRequestError(
        json.error?.message || `Request failed with HTTP ${response.status}`,
        response.status,
        json.error?.code || 'API_ERROR'
      );
    }
    return json.data as TDone;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let donePayload: TDone | undefined;

  const dispatchBlock = (block: string) => {
    let evName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) evName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    const raw = dataLines.join('\n');
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (evName === 'meta') handlers.onMeta?.(parsed as TMeta);
    else if (evName === 'status')
      handlers.onStatus?.(
        parsed as { phase?: string; stageKey?: string; label?: string; toolsUsed?: string[] }
      );
    else if (evName === 'token') {
      const delta = (parsed as { delta?: string }).delta;
      if (delta) handlers.onToken?.(delta);
    } else if (evName === 'done') {
      donePayload = parsed as TDone;
      handlers.onDone?.(donePayload);
    } else if (evName === 'error') {
      const msg = (parsed as { message?: string }).message || 'Streaming error';
      throw new ApiRequestError(msg, 503, 'STREAM_ERROR');
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      if (part.trim()) dispatchBlock(part);
    }
  }
  if (buffer.trim()) dispatchBlock(buffer);

  if (donePayload === undefined) {
    throw new ApiRequestError('Stream ended unexpectedly without final payload', 502, 'STREAM_INCOMPLETE');
  }
  return donePayload;
}

export interface HydratedBackendBundle {
  token?: string;
  student: StudentProfile & { id: string };
  progress: {
    completedEarlyIds: string[];
    completedChapterIds: string[];
    passedQuizChapterIds: string[];
    passedRoadmapKeys: string[];
    earnedBadgeIds: string[];
    bookmarkedResourceIds: string[];
    quizScores: Record<string, number>;
    weeklyProgress: DailyProgressPoint[];
    apexMasteryHistory?: unknown[];
    studySecondsBySubject: Record<string, number>;
    autoGameInviteCount: number;
    rewardedIds: string[];
    dailyStarsEarned: number;
    weeklyStarsEarned: number;
    lastRewardDate: string;
    studyTasks: StudyTask[];
    calendarEvents: CalendarEvent[];
  };
}

export interface AiStatusPayload {
  available: boolean;
  provider: string;
  model: string;
  reason?: string;
  rag?: {
    documentsIndexed: number;
    chunksIndexed: number;
    vectorStore: string;
  };
}

export interface AiCitation {
  title: string;
  subject: string;
  chapter: string | null;
  classLevel: string | null;
  similarity: number;
  sourceType: string;
}

export interface AiChatPayload {
  conversationId: string;
  reply: string;
  citations: AiCitation[];
  toolsUsed: string[];
  model: string;
  provider: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  latencyMs: number;
}

export interface AiConversationSummary {
  id: string;
  title: string;
  subject: string | null;
  classLevel: string;
  updatedAt: string;
  _count?: { messages: number };
}

export interface AiConversationDetail {
  id: string;
  title: string;
  messages: {
    id: string;
    role: 'user' | 'assistant' | 'tool';
    content: string;
    citationsJson?: AiCitation[] | null;
    toolCallsJson?: string[] | null;
    attachmentName?: string | null;
    createdAt: string;
  }[];
}

export type GoogleAuthResponse =
  | {
      requiresOnboarding: true;
      isNewAccount: true;
      googleProfile: { email: string; name: string; picture: string | null };
    }
  | (HydratedBackendBundle & {
      requiresOnboarding: false;
      isNewAccount: boolean;
      token: string;
    });

export const authApi = {
  register: (payload: {
    email: string;
    password: string;
    name: string;
    ageOrDob?: string;
    isUnder18: boolean;
    guardianAssisted: boolean;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    guardianConsentAccepted: boolean;
    category: EducationCategory;
    classLevel: ClassLevel;
    board: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language: PreferredLanguage;
    onboarded: boolean;
  }) =>
    apiFetch<HydratedBackendBundle & { token: string }>('/auth/register', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  login: (payload: {
    email: string;
    password: string;
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
  }) =>
    apiFetch<HydratedBackendBundle & { token: string }>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  me: () => apiFetch<HydratedBackendBundle>('/auth/me'),

  googleLogin: (payload: {
    credential: string;
    ageOrDob?: string;
    isUnder18?: boolean;
    guardianAssisted?: boolean;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    guardianConsentAccepted?: boolean;
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
  }) =>
    apiFetch<GoogleAuthResponse>('/auth/google', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    }),

  googleConfig: () =>
    apiFetch<{ configured: boolean }>('/auth/google/config', {
      auth: false,
    }),

  logout: () => apiFetch<{ message: string }>('/auth/logout', { method: 'POST' }),
};

export const studentApi = {
  updatePreferences: (prefs: {
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
    onboarded?: boolean;
  }) =>
    apiFetch<HydratedBackendBundle>('/students/preferences', {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    }),

  createTask: (payload: { title: string; subject: string; due: string }) =>
    apiFetch<StudyTask>('/students/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleTask: (taskId: string) =>
    apiFetch<StudyTask>(`/students/tasks/${encodeURIComponent(taskId)}/toggle`, {
      method: 'PATCH',
    }),

  createCalendarEvent: (payload: Omit<CalendarEvent, 'id' | 'completed'>) =>
    apiFetch<CalendarEvent>('/students/calendar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleCalendarEvent: (eventId: string) =>
    apiFetch<CalendarEvent>(`/students/calendar/${encodeURIComponent(eventId)}/toggle`, {
      method: 'PATCH',
    }),
};

export const learningApi = {
  claimRewards: (items: { rewardId: string; attemptNumber?: number }[], label?: string) =>
    apiFetch<{ outcome: { awarded: boolean; points: number; stars: number; duplicate: boolean } } & HydratedBackendBundle>(
      '/rewards/claim',
      {
        method: 'POST',
        body: JSON.stringify({ items, label }),
      }
    ),

  completeEarlyActivity: (activityId: string, starsEarned = 3) =>
    apiFetch<HydratedBackendBundle>('/activities/complete', {
      method: 'POST',
      body: JSON.stringify({ activityId, starsEarned }),
    }),

  completeChapter: (chapterId: string) =>
    apiFetch<HydratedBackendBundle>('/progress/chapters/complete', {
      method: 'POST',
      body: JSON.stringify({ chapterId }),
    }),

  submitQuiz: (payload: {
    chapterId: string;
    subjectName?: string;
    scorePct: number;
    correctCount?: number;
    totalCount?: number;
    roadmapKey?: string;
    wrongQuestions?: {
      questionId: string;
      prompt: string;
      selectedOption: string;
      correctOption: string;
      subject?: string;
      chapter?: string;
      topic?: string;
      attemptNumber?: number;
    }[];
  }) =>
    apiFetch<HydratedBackendBundle & { quizAttemptId?: string }>('/quizzes/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordStudySession: (subjectName: string, activeSeconds: number) =>
    apiFetch<HydratedBackendBundle>('/study-sessions', {
      method: 'POST',
      body: JSON.stringify({ subjectName, activeSeconds }),
    }),

  toggleBookmark: (resourceId: string) =>
    apiFetch<HydratedBackendBundle>('/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify({ resourceId }),
    }),
};

export interface LlmHealthPayload {
  available: boolean;
  provider: string;
  model: string;
  respondedRecently: boolean;
  typicalLatencyMs: number | null;
  slow: boolean;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  reason?: string;
}

export const aiApi = {
  getHealth: (probe = true) =>
    apiFetch<LlmHealthPayload>(`/ai/health?probe=${probe ? 'true' : 'false'}`, { auth: false }),

  getStatus: () => apiFetch<AiStatusPayload>('/ai/status', { auth: false }),

  chat: (payload: {
    conversationId?: string;
    message: string;
    attachment?: File;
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
  }) => {
    if (payload.attachment) {
      const form = new FormData();
      form.append('message', payload.message);
      if (payload.conversationId) form.append('conversationId', payload.conversationId);
      if (payload.context) form.append('context', JSON.stringify(payload.context));
      form.append('attachment', payload.attachment);
      return apiFetch<AiChatPayload>('/ai/chat', { method: 'POST', body: form });
    }
    return apiFetch<AiChatPayload>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        conversationId: payload.conversationId,
        message: payload.message,
        context: payload.context,
      }),
    });
  },

  chatStream: async (
    payload: {
      conversationId?: string;
      message: string;
      attachment?: File;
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
    handlers: SseStreamHandlers<{ conversationId: string; citations: AiCitation[] }, AiChatPayload>
  ): Promise<AiChatPayload> => {
    try {
      let body: BodyInit;
      if (payload.attachment) {
        const form = new FormData();
        form.append('message', payload.message);
        if (payload.conversationId) form.append('conversationId', payload.conversationId);
        if (payload.context) form.append('context', JSON.stringify(payload.context));
        form.append('attachment', payload.attachment);
        body = form;
      } else {
        body = JSON.stringify({
          conversationId: payload.conversationId,
          message: payload.message,
          context: payload.context,
        });
      }
      return await streamSseRequest<AiChatPayload, { conversationId: string; citations: AiCitation[] }>(
        '/ai/chat/stream',
        { method: 'POST', body },
        handlers
      );
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 404 || err.status === 405)) {
        return aiApi.chat(payload);
      }
      throw err;
    }
  },

  listConversations: () => apiFetch<AiConversationSummary[]>('/ai/conversations'),

  getConversation: (id: string) =>
    apiFetch<AiConversationDetail>(`/ai/conversations/${encodeURIComponent(id)}`),

  deleteConversation: (id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/ai/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  explain: (payload: {
    concept: string;
    depth?: 'simple' | 'standard' | 'detailed';
    context?: Record<string, string | undefined>;
  }) =>
    apiFetch<{ explanation: string; citations: AiCitation[]; model: string; provider: string }>(
      '/ai/explain',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  generateQuestions: (payload: {
    subject: string;
    chapter?: string;
    questionType?: 'practice' | 'mcq' | 'quiz' | 'application' | 'revision';
    difficulty?: 'Easy' | 'Medium' | 'Challenge';
    count?: number;
    language?: string;
  }) =>
    apiFetch<{ questionsText: string; citations: AiCitation[]; model: string; provider: string }>(
      '/ai/generate-questions',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  summarize: (payload: {
    subject: string;
    chapter: string;
    includeFlashcards?: boolean;
    language?: string;
  }) =>
    apiFetch<{ summaryText: string; citations: AiCitation[]; model: string; provider: string }>(
      '/ai/summarize',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
};
