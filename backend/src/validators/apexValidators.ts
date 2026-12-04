import { z } from 'zod';

export const ApexLanguageSchema = z.enum(['EN', 'KN']).default('EN');

export const ApexQuizQuestionInputSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  prompt: z.string().min(3).max(600),
  options: z.array(z.string().min(1).max(260)).min(2).max(6),
  correctIndex: z.number().int().min(0).max(5),
  explanation: z.string().max(600).optional().default('Review the chapter formula and key concept.'),
  topic: z.string().max(180).optional(),
});

export const ApexStartSchema = z.object({
  subject: z.string().min(1).max(120),
  chapterId: z.string().min(1).max(120),
  chapter: z.string().min(1).max(200),
  topic: z.string().max(200).optional(),
  availableTopics: z.array(z.string().min(1).max(180)).max(20).optional().default([]),
  chapterQuiz: z.array(ApexQuizQuestionInputSchema).max(15).optional().default([]),
  language: ApexLanguageSchema,
});

export const ApexDiagnoseSchema = z.object({
  subject: z.string().min(1).max(120),
  chapterId: z.string().min(1).max(120),
  chapter: z.string().min(1).max(200),
  concept: z.string().min(1).max(220),
  language: ApexLanguageSchema,
  questions: z
    .array(
      ApexQuizQuestionInputSchema.extend({
        id: z.string().min(1).max(120),
      })
    )
    .min(1)
    .max(5),
  answers: z.record(z.string(), z.number().int().min(0).max(5)),
});

export const ApexReteachSchema = z.object({
  subject: z.string().min(1).max(120),
  chapterId: z.string().min(1).max(120),
  chapter: z.string().min(1).max(200),
  concept: z.string().min(1).max(220),
  language: ApexLanguageSchema,
  mode: z.enum(['simpler', 'example', 'custom']).default('simpler'),
  studentMessage: z.string().max(600).optional(),
  previousExplanation: z.string().max(1200).optional(),
});

export const ApexEvaluateSchema = z.object({
  subject: z.string().min(1).max(120),
  chapterId: z.string().min(1).max(120),
  chapter: z.string().min(1).max(200),
  concept: z.string().min(1).max(220),
  language: ApexLanguageSchema,
  diagnosticScorePct: z.number().min(0).max(100),
  diagnosticCorrect: z.number().int().min(0).max(20),
  diagnosticTotal: z.number().int().min(1).max(20),
  studentExplanation: z.string().min(3).max(2000),
  realWorldExample: z.string().max(800).optional().default(''),
  availableTopics: z.array(z.string().min(1).max(180)).max(20).optional().default([]),
});

export const ApexHistoryQuerySchema = z.object({
  subject: z.string().max(120).optional(),
  chapterId: z.string().max(120).optional(),
});

export const ApexRubricOutputSchema = z.object({
  conceptUnderstanding: z.number().min(0).max(100),
  logicalReasoning: z.number().min(0).max(100),
  realWorldApplication: z.number().min(0).max(100),
  feedbackSummary: z.string().min(5).max(800),
  revisionNeeded: z.boolean(),
  revisionReason: z.string().max(300),
  nextConceptSuggestion: z.string().min(2).max(200),
});
