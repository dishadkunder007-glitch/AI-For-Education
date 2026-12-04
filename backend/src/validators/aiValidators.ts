import { z } from 'zod';

const AcademicContextSchema = z
  .object({
    subject: z.string().max(100).optional(),
    chapter: z.string().max(180).optional(),
    topic: z.string().max(180).optional(),
    activity: z.string().max(180).optional(),
    language: z.string().max(40).optional(),
    classLevel: z.string().max(40).optional(),
    stream: z.string().max(60).optional(),
    board: z.string().max(80).optional(),
  })
  .optional();

export const AiChatSchema = z.object({
  conversationId: z.string().max(80).optional(),
  message: z.string().min(1).max(4000),
  attachmentText: z.string().max(12000).optional(),
  attachmentName: z.string().max(200).optional(),
  context: AcademicContextSchema,
});

export const AiExplainSchema = z.object({
  concept: z.string().min(1).max(500),
  depth: z.enum(['simple', 'standard', 'detailed']).optional().default('standard'),
  context: AcademicContextSchema,
});

export const AiGenerateQuestionsSchema = z.object({
  subject: z.string().min(1).max(100),
  chapter: z.string().max(180).optional(),
  topic: z.string().max(180).optional(),
  questionType: z.enum(['practice', 'mcq', 'quiz', 'application', 'revision']).optional().default('mcq'),
  difficulty: z.enum(['Easy', 'Medium', 'Challenge']).optional().default('Medium'),
  count: z.number().int().min(1).max(10).optional().default(5),
  language: z.string().max(40).optional(),
});

export const AiSummarizeSchema = z.object({
  subject: z.string().min(1).max(100),
  chapter: z.string().min(1).max(180),
  includeFlashcards: z.boolean().optional().default(true),
  language: z.string().max(40).optional(),
});

export const IngestDocumentSchema = z.object({
  sourceKey: z.string().min(2).max(140),
  title: z.string().min(2).max(200),
  sourceType: z.enum([
    'chapter_summary',
    'moral_story',
    'early_card',
    'career_guide',
    'practical_lab',
    'uploaded_material',
  ]),
  educationStage: z.enum(['early', 'school', 'puc']),
  classLevel: z.string().max(40).optional(),
  board: z.string().max(80).optional(),
  stream: z.string().max(60).optional(),
  subject: z.string().min(1).max(100),
  chapter: z.string().max(180).optional(),
  topic: z.string().max(180).optional(),
  language: z.string().max(40).optional().default('English'),
  content: z.string().min(20).max(100000),
});
