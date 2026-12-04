import { z } from 'zod';
import { WrongQuestionSignalSchema } from './teachBackMistakeValidators.js';

export const RewardBatchSchema = z.object({
  items: z
    .array(
      z.object({
        rewardId: z.string().min(1).max(160),
        attemptNumber: z.number().int().min(1).max(20).default(1),
      })
    )
    .min(1)
    .max(100),
  label: z.string().min(1).max(160).optional().default('Questions Solved!'),
});

export const CompleteActivitySchema = z.object({
  activityId: z.string().min(1).max(120),
  starsEarned: z.number().int().min(1).max(10).optional().default(3),
});

export const ChapterCompleteSchema = z.object({
  chapterId: z.string().min(1).max(120),
});

export const ChapterQuizSubmitSchema = z.object({
  chapterId: z.string().min(1).max(120),
  subjectName: z.string().min(1).max(100).optional(),
  scorePct: z.number().int().min(0).max(100),
  correctCount: z.number().int().min(0).max(200).optional().default(0),
  totalCount: z.number().int().min(1).max(200).optional().default(1),
  roadmapKey: z.string().max(120).optional(),
  answers: z.record(z.string(), z.number().int()).optional().default({}),
  wrongQuestions: z.array(WrongQuestionSignalSchema).max(40).optional(),
});

export const MockSubmitSchema = z.object({
  classLabel: z.string().min(1).max(40),
  subjectName: z.string().min(1).max(100),
  answers: z.record(z.string(), z.number().int()),
  durationSec: z.number().int().min(0).max(18000).optional().default(0),
});

export const OmrSubmitSchema = z.object({
  stream: z.enum(['Science', 'Commerce', 'Arts / Humanities']),
  scienceCombo: z.enum(['PCMB', 'PCMC']).optional(),
  subjectFilter: z.string().max(80).optional(),
  answers: z.record(z.string(), z.number().int()),
});

export const StudySessionSchema = z.object({
  subjectName: z.string().min(1).max(100),
  activeSeconds: z.number().int().min(1).max(43200),
});

export const ToggleBookmarkSchema = z.object({
  resourceId: z.string().min(1).max(120),
});

export const CreateTaskSchema = z.object({
  title: z.string().min(1).max(200),
  subject: z.string().min(1).max(100),
  due: z.string().min(1).max(80),
});

export const CreateCalendarEventSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(1).max(200),
  type: z.enum(['study', 'exam', 'assignment', 'goal', 'revision', 'reminder']),
  subject: z.string().min(1).max(100),
});
