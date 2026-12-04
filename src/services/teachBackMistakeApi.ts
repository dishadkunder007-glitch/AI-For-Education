import {
  API_BASE_URL,
  ApiRequestError,
  BackendUnavailableError,
  getAuthToken,
  SseStreamHandlers,
  streamSseRequest,
} from './apiClient';

export async function featureFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const token = getAuthToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new BackendUnavailableError(
      `Cannot connect to ANVIKSHA backend at ${API_BASE_URL}. Ensure the Express server is running.`
    );
  }

  let json: { success?: boolean; data?: T; error?: { code?: string; message?: string } };
  try {
    json = await res.json();
  } catch {
    throw new ApiRequestError(`Invalid server response (${res.status})`, res.status);
  }

  if (!res.ok || json.success === false) {
    throw new ApiRequestError(
      json.error?.message || `Request failed (${res.status})`,
      res.status,
      json.error?.code || 'API_ERROR'
    );
  }

  return json.data as T;
}

export interface TeachBackTurnDTO {
  id: string;
  sessionId: string;
  role: 'STUDENT' | 'MASCOT';
  content: string;
  inputMode: 'TEXT' | 'VOICE';
  createdAt: string;
}

export interface TeachBackSessionDTO {
  id: string;
  subject: string;
  chapter: string;
  concept: string;
  language: 'EN' | 'KN';
  mascot: string;
  status: 'ACTIVE' | 'COMPLETED' | 'ABANDONED';
  turnCount: number;
  score: number | null;
  coveredPoints: string[];
  missedPoints: string[];
  incorrectPoints: string[];
  feedbackSummary: string | null;
  xpAwarded: number;
  createdAt: string;
  completedAt: string | null;
}

export interface MistakeAnalysisItemDTO {
  id: string;
  quizAttemptId: string;
  questionId: string;
  subject: string;
  chapter: string;
  topic: string | null;
  category:
    | 'CONCEPT_GAP'
    | 'CARELESS_SLIP'
    | 'MISREAD_QUESTION'
    | 'TIME_PRESSURE'
    | 'CALCULATION_ERROR'
    | 'OTHER';
  confidence: number;
  explanation: string;
  suggestedFix: string;
  timeSpentSeconds: number | null;
  createdAt: string;
}

export interface MistakeFingerprintResponseDTO {
  fingerprint: {
    id: string;
    subject: string;
    countsByCategory: Record<string, number>;
    topWeakTopics: { subject: string; chapter: string; topic: string; count: number }[];
    lastComputedAt: string;
  };
  totalMistakes: number;
  dominantCategory: string | null;
  summaryText: string;
  recentTrend: { id: string; category: string; subject: string; topic: string | null; createdAt: string }[];
}

export interface MistakeRevisionPlanDTO {
  totalMistakes: number;
  summaryText: string;
  weakTopics: { subject: string; chapter: string; topic: string; count: number }[];
  planSteps: {
    priority: number;
    category: string;
    count: number;
    subject: string;
    chapter: string;
    actionText: string;
    resourceType: string;
  }[];
  recommendedResources: {
    id: string;
    externalId: string;
    title: string;
    subjectName: string;
    chapterTitle: string;
    resourceType: string;
    summary: string;
  }[];
}

export const teachBackApi = {
  start: (payload: {
    subject: string;
    chapter: string;
    concept: string;
    language: 'EN' | 'KN';
    inputMode: 'TEXT' | 'VOICE';
  }) =>
    featureFetch<{
      session: TeachBackSessionDTO;
      openingTurn: TeachBackTurnDTO;
      usedFallback?: boolean;
      citations: { title: string; chapter: string | null; similarity: number }[];
    }>('/ai/teach-back/start', { method: 'POST', body: JSON.stringify(payload) }),

  startStream: async (
    payload: {
      subject: string;
      chapter: string;
      concept: string;
      language: 'EN' | 'KN';
      inputMode: 'TEXT' | 'VOICE';
    },
    handlers: SseStreamHandlers<
      { session: TeachBackSessionDTO; citations: { title: string; chapter: string | null; similarity: number }[] },
      {
        session: TeachBackSessionDTO;
        openingTurn: TeachBackTurnDTO;
        citations: { title: string; chapter: string | null; similarity: number }[];
        usedFallback?: boolean;
      }
    >
  ) => {
    try {
      return await streamSseRequest<
        {
          session: TeachBackSessionDTO;
          openingTurn: TeachBackTurnDTO;
          citations: { title: string; chapter: string | null; similarity: number }[];
          usedFallback?: boolean;
        },
        { session: TeachBackSessionDTO; citations: { title: string; chapter: string | null; similarity: number }[] }
      >(
        '/ai/teach-back/start/stream',
        { method: 'POST', body: JSON.stringify(payload) },
        handlers
      );
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 404 || err.status === 405)) {
        return teachBackApi.start(payload);
      }
      throw err;
    }
  },

  sendMessage: (
    sessionId: string,
    payload: { message: string; inputMode: 'TEXT' | 'VOICE' }
  ) =>
    featureFetch<{
      studentTurn: TeachBackTurnDTO;
      mascotTurn: TeachBackTurnDTO;
      usedFallback?: boolean;
      turnCount: number;
      maxTurns: number;
      readyToFinish: boolean;
    }>(`/ai/teach-back/${encodeURIComponent(sessionId)}/message`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendMessageStream: async (
    sessionId: string,
    payload: { message: string; inputMode: 'TEXT' | 'VOICE' },
    handlers: SseStreamHandlers<
      { studentTurn: TeachBackTurnDTO; turnCount: number; maxTurns: number },
      {
        studentTurn: TeachBackTurnDTO;
        mascotTurn: TeachBackTurnDTO;
        usedFallback?: boolean;
        turnCount: number;
        maxTurns: number;
        readyToFinish: boolean;
      }
    >
  ) => {
    try {
      return await streamSseRequest<
        {
          studentTurn: TeachBackTurnDTO;
          mascotTurn: TeachBackTurnDTO;
          usedFallback?: boolean;
          turnCount: number;
          maxTurns: number;
          readyToFinish: boolean;
        },
        { studentTurn: TeachBackTurnDTO; turnCount: number; maxTurns: number }
      >(
        `/ai/teach-back/${encodeURIComponent(sessionId)}/message/stream`,
        { method: 'POST', body: JSON.stringify(payload) },
        handlers
      );
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 404 || err.status === 405)) {
        return teachBackApi.sendMessage(sessionId, payload);
      }
      throw err;
    }
  },

  finish: (sessionId: string) =>
    featureFetch<{
      alreadyCompleted: boolean;
      session: TeachBackSessionDTO;
      evaluation?: {
        score: number;
        coveredPoints: string[];
        missedPoints: string[];
        incorrectPoints: string[];
        feedbackSummary: string;
        suggestedNextSection: string;
        usedFallback?: boolean;
      };
      usedFallback?: boolean;
      xpAwarded: number;
      newlyUnlockedBadges: string[];
    }>(`/ai/teach-back/${encodeURIComponent(sessionId)}/finish`, { method: 'POST' }),

  finishStream: async (
    sessionId: string,
    handlers: SseStreamHandlers<
      Record<string, unknown>,
      {
        alreadyCompleted: boolean;
        session: TeachBackSessionDTO;
        evaluation?: {
          score: number;
          coveredPoints: string[];
          missedPoints: string[];
          incorrectPoints: string[];
          feedbackSummary: string;
          suggestedNextSection: string;
          usedFallback?: boolean;
        };
        usedFallback?: boolean;
        xpAwarded: number;
        newlyUnlockedBadges: string[];
      }
    >
  ) => {
    try {
      return await streamSseRequest<{
        alreadyCompleted: boolean;
        session: TeachBackSessionDTO;
        evaluation?: {
          score: number;
          coveredPoints: string[];
          missedPoints: string[];
          incorrectPoints: string[];
          feedbackSummary: string;
          suggestedNextSection: string;
          usedFallback?: boolean;
        };
        usedFallback?: boolean;
        xpAwarded: number;
        newlyUnlockedBadges: string[];
      }>(`/ai/teach-back/${encodeURIComponent(sessionId)}/finish/stream`, { method: 'POST' }, handlers);
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 404 || err.status === 405)) {
        return teachBackApi.finish(sessionId);
      }
      throw err;
    }
  },

  history: (page = 1, limit = 10) =>
    featureFetch<{ items: TeachBackSessionDTO[]; total: number; page: number; totalPages: number }>(
      `/ai/teach-back/history?page=${page}&limit=${limit}`
    ),
};

export const mistakeApi = {
  analyze: (payload: {
    quizAttemptId: string;
    language: 'EN' | 'KN';
    wrongQuestions: {
      questionId: string;
      prompt: string;
      selectedOption: string;
      correctOption: string;
      subject?: string;
      chapter?: string;
      topic?: string;
      timeSpentSeconds?: number;
      answerChangeCount?: number;
      relatedCorrectCount?: number;
      attemptNumber?: number;
    }[];
  }) =>
    featureFetch<{ analyses: MistakeAnalysisItemDTO[]; fingerprint: unknown }>('/ai/mistakes/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getFingerprint: (subject?: string) =>
    featureFetch<MistakeFingerprintResponseDTO>(
      `/ai/mistakes/fingerprint${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`
    ),

  getRevisionPlan: () =>
    featureFetch<MistakeRevisionPlanDTO>('/ai/mistakes/revision-plan'),

  getHistory: (page = 1, limit = 10) =>
    featureFetch<{ items: MistakeAnalysisItemDTO[]; total: number }>(
      `/ai/mistakes/history?page=${page}&limit=${limit}`
    ),
};

export interface GuardianWeeklyReportTextBlockDTO {
  summaryText: string;
  homeTipTitle: string;
  homeTip: string;
  encouragement: string;
  topMistakeLabel: string;
}

export interface GuardianWeeklyReportDTO {
  consentAccepted: boolean;
  message?: string;
  periodStart: string;
  periodEnd: string;
  studentFirstName: string;
  classLevel: string;
  guardianName: string | null;
  chaptersStudiedCount: number;
  chaptersStudiedTitles: string[];
  studyMinutesLast7Days: number;
  quizTrend: {
    attemptsCount: number;
    averageScore: number | null;
    earliestScore: number | null;
    latestScore: number | null;
    deltaPct: number | null;
    direction: 'up' | 'down' | 'steady' | 'none';
  };
  teachBack: {
    sessionsCount: number;
    averageScore: number | null;
  };
  topMistakeCategory: string | null;
  topMistakeCount: number;
  totalMistakesLast7Days: number;
  usedFallback: boolean;
  localized: {
    EN: GuardianWeeklyReportTextBlockDTO;
    KN: GuardianWeeklyReportTextBlockDTO;
  };
}

export const guardianApi = {
  getWeeklyReport: (lang: 'EN' | 'KN' = 'EN', enrich = true) =>
    featureFetch<GuardianWeeklyReportDTO>(
      `/students/guardian-weekly-report?lang=${lang}&enrich=${enrich ? 'true' : 'false'}`
    ),
};
