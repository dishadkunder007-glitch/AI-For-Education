import { featureFetch } from './teachBackMistakeApi';
import { FeatureUiLang } from '../i18n/teachBackMistakeStrings';

export type ApexMasteryStatus = 'MASTERED' | 'DEVELOPING' | 'NEEDS_FOUNDATION';

export interface ApexDiagnosticQuestionDTO {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface ApexConceptMasteryRecordDTO {
  id: string;
  subject: string;
  chapterId: string;
  chapter: string;
  concept: string;
  language: 'EN' | 'KN';
  status: ApexMasteryStatus;
  diagnosticScorePct: number;
  diagnosticCorrect: number;
  diagnosticTotal: number;
  conceptUnderstanding: number;
  logicalReasoning: number;
  realWorldApplication: number;
  overallMasteryPct: number;
  retentionCheckPrompt: string;
  nextReviewAt: string;
  revisionRecommended: boolean;
  nextConceptSuggestion: string;
  usedFallback: boolean;
  checkedAt: string;
}

export interface ApexStartResponse {
  subject: string;
  chapterId: string;
  chapter: string;
  selectedConcept: string;
  language: FeatureUiLang;
  classLevel: string;
  board: string;
  masteredConcepts: string[];
  needsRevisionConcepts: string[];
  skipAlreadyMasteredNote: string | null;
  questions: ApexDiagnosticQuestionDTO[];
  citations: { title: string; chapter: string | null; similarity: number }[];
  previousMastery: ApexConceptMasteryRecordDTO[];
}

export interface ApexDiagnoseResponse {
  diagnosticScorePct: number;
  diagnosticCorrect: number;
  diagnosticTotal: number;
  questionResults: {
    id: string;
    prompt: string;
    topic: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }[];
  prerequisiteGaps: string[];
  encouragingHeadline: string;
  adaptiveExplanation: string;
  simpleExample: string;
  usedFallback: boolean;
  language: FeatureUiLang;
  citations: { title: string; chapter: string | null; similarity: number }[];
}

export interface ApexEvaluateResponse {
  record: ApexConceptMasteryRecordDTO;
  feedbackSummary: string;
  revisionConcepts: string[];
  recommendedPracticeQuestions: {
    id: string;
    prompt: string;
    topic: string;
    difficulty: string;
  }[];
  nextConceptSuggestion: string;
  usedFallback: boolean;
}

export const apexApi = {
  start: (payload: {
    subject: string;
    chapterId: string;
    chapter: string;
    topic?: string;
    availableTopics?: string[];
    chapterQuiz?: {
      id?: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation?: string;
      topic?: string;
    }[];
    language: FeatureUiLang;
  }) =>
    featureFetch<ApexStartResponse>('/ai/apex/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  diagnose: (payload: {
    subject: string;
    chapterId: string;
    chapter: string;
    concept: string;
    language: FeatureUiLang;
    questions: ApexDiagnosticQuestionDTO[];
    answers: Record<string, number>;
  }) =>
    featureFetch<ApexDiagnoseResponse>('/ai/apex/diagnose', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reteach: (payload: {
    subject: string;
    chapterId: string;
    chapter: string;
    concept: string;
    language: FeatureUiLang;
    mode: 'simpler' | 'example' | 'custom';
    studentMessage?: string;
    previousExplanation?: string;
  }) =>
    featureFetch<{
      language: FeatureUiLang;
      explanation: string;
      example: string;
      usedFallback: boolean;
    }>('/ai/apex/reteach', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  evaluate: (payload: {
    subject: string;
    chapterId: string;
    chapter: string;
    concept: string;
    language: FeatureUiLang;
    diagnosticScorePct: number;
    diagnosticCorrect: number;
    diagnosticTotal: number;
    studentExplanation: string;
    realWorldExample?: string;
    availableTopics?: string[];
  }) =>
    featureFetch<ApexEvaluateResponse>('/ai/apex/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  history: (filters?: { subject?: string; chapterId?: string }) => {
    const qs = new URLSearchParams();
    if (filters?.subject) qs.set('subject', filters.subject);
    if (filters?.chapterId) qs.set('chapterId', filters.chapterId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return featureFetch<{
      items: ApexConceptMasteryRecordDTO[];
      summary: {
        totalChecked: number;
        masteredCount: number;
        developingCount: number;
        needsFoundationCount: number;
        dueForRetentionCount: number;
      };
    }>(`/ai/apex/history${suffix}`);
  },
};
