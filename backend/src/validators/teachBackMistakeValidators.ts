import { z } from 'zod';

export const TeachBackLanguageSchema = z.enum(['EN', 'KN']).default('EN');
export const TeachBackInputModeSchema = z.enum(['TEXT', 'VOICE']).default('TEXT');

export const StartTeachBackSchema = z.object({
  subject: z.string().min(1).max(120),
  chapter: z.string().min(1).max(200),
  concept: z.string().min(2).max(240),
  language: TeachBackLanguageSchema,
  inputMode: TeachBackInputModeSchema,
});

export const TeachBackMessageSchema = z.object({
  message: z.string().min(1).max(1200),
  inputMode: TeachBackInputModeSchema,
});

export const TeachBackHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const TeachBackEvaluationOutputSchema = z.object({
  score: z.number().min(0).max(100),
  coveredPoints: z.array(z.string().max(260)).max(12),
  missedPoints: z.array(z.string().max(260)).max(12),
  incorrectPoints: z.array(z.string().max(260)).max(12),
  feedbackSummary: z.string().min(5).max(800),
  suggestedNextSection: z.string().min(2).max(200),
});

export const MistakeCategorySchema = z.enum([
  'CONCEPT_GAP',
  'CARELESS_SLIP',
  'MISREAD_QUESTION',
  'TIME_PRESSURE',
  'CALCULATION_ERROR',
  'OTHER',
]);

export type MistakeCategory = z.infer<typeof MistakeCategorySchema>;

export const WrongQuestionSignalSchema = z.object({
  questionId: z.string().min(1).max(140),
  prompt: z.string().min(1).max(1000),
  selectedOption: z.string().min(1).max(400),
  correctOption: z.string().min(1).max(400),
  subject: z.string().min(1).max(120).optional(),
  chapter: z.string().min(1).max(200).optional(),
  topic: z.string().max(180).optional(),
  timeSpentSeconds: z.number().int().min(0).max(3600).optional(),
  answerChangeCount: z.number().int().min(0).max(50).optional().default(0),
  remainingTimeSec: z.number().int().min(0).max(18000).optional(),
  relatedCorrectCount: z.number().int().min(0).max(50).optional().default(0),
  attemptNumber: z.number().int().min(1).max(20).optional().default(1),
});

export const AnalyzeMistakesSchema = z.object({
  quizAttemptId: z.string().min(1).max(120),
  wrongQuestions: z.array(WrongQuestionSignalSchema).min(1).max(40),
  language: z.enum(['EN', 'KN']).optional().default('EN'),
});

export const MistakeHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
  subject: z.string().max(120).optional(),
});

export const LlmMistakeClassificationSchema = z.object({
  category: MistakeCategorySchema,
  confidence: z.number().min(0).max(1),
  explanation: z.string().min(5).max(500),
  suggestedFix: z.string().min(5).max(400),
});

export const GuardianWeeklyReportQuerySchema = z.object({
  lang: z.enum(['EN', 'KN']).optional().default('EN'),
  enrich: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((v) => (v === 'false' || v === false ? false : true)),
});

export const GuardianWeeklyLlmSchema = z.object({
  summaryText: z.string().min(8).max(420),
  homeTipTitle: z.string().min(3).max(120),
  homeTip: z.string().min(8).max(360),
});
