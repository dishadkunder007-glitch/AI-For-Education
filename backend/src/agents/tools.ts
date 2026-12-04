import { z } from 'zod';
import { prisma } from '../database/prismaClient.js';
import { retrieveCurriculumChunks } from '../rag/retriever.js';
import { LlmToolDefinition } from '../services/llmService.js';
import { getStudentAcademicContext } from '../services/studentService.js';
import { StudentAcademicContext } from '../models/types.js';
import { evaluateTeachBackExplanation } from '../services/teachBackService.js';
import { getMistakeFingerprintSummary, getMistakeRevisionPlan } from '../services/mistakeAutopsyService.js';

export const AGENT_TOOL_DEFINITIONS: LlmToolDefinition[] = [
  {
    name: 'get_student_context',
    description: 'Get student stage, classLevel, board, stream, and language.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'search_curriculum',
    description: 'Search pgvector syllabus docs filtered by student class and subject.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        subject: { type: 'string' },
        chapter: { type: 'string' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_chapter_content',
    description: 'Fetch chapter topics, summary, and formulas.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        chapterTitle: { type: 'string' },
      },
      required: ['subject'],
    },
  },
  {
    name: 'get_student_progress',
    description: 'Get XP, stars, completed chapters, and quiz scores.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'recommend_next_topic',
    description: 'Recommend next uncompleted topic or chapter needing revision.',
    parameters: {
      type: 'object',
      properties: { subject: { type: 'string' } },
      required: [],
    },
  },
  {
    name: 'generate_practice_questions',
    description: 'Fetch class-specific practice questions for a subject and difficulty.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Challenge'] },
        count: { type: 'number' },
      },
      required: ['subject'],
    },
  },
  {
    name: 'generate_quiz',
    description: 'Fetch chapter quiz questions with answers and explanations.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        chapter: { type: 'string' },
        count: { type: 'number' },
      },
      required: ['subject'],
    },
  },
  {
    name: 'generate_revision_notes',
    description: 'Retrieve key definitions and formulas for chapter revision.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        chapter: { type: 'string' },
      },
      required: ['subject'],
    },
  },
  {
    name: 'save_learning_summary',
    description: 'Save a revision study task to the student planner.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        subject: { type: 'string' },
        due: { type: 'string' },
      },
      required: ['title', 'subject'],
    },
  },
  {
    name: 'evaluate_explanation',
    description: 'Score a student Teach-Back explanation against retrieved syllabus chunks.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        chapter: { type: 'string' },
        concept: { type: 'string' },
        transcript: { type: 'string' },
        language: { type: 'string', enum: ['EN', 'KN'] },
      },
      required: ['subject', 'chapter', 'concept', 'transcript'],
    },
  },
  {
    name: 'analyze_mistake_pattern',
    description: 'Inspect student mistake fingerprint categories and weak topics for personalized revision advice.',
    parameters: {
      type: 'object',
      properties: { subject: { type: 'string' } },
      required: [],
    },
  },
];

export function selectToolsForPrompt(message: string): LlmToolDefinition[] {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // Skip tool declarations on simple greetings or short conversational turns
  const isSimpleGreeting =
    /^(hi|hello|hey|good morning|good afternoon|good evening|namaste|namaskara|ನಮಸ್ಕಾರ|thanks|thank you|ok|okay|bye)[!.,?\s]*$/i.test(
      trimmed
    );
  if (isSimpleGreeting) {
    return [];
  }

  const names = new Set<string>();

  if (/search|lookup|syllabus|find in book/.test(lower)) {
    names.add('search_curriculum');
  }
  if (/progress|score|xp|star|next|recommend|what should i study|revise next/.test(lower)) {
    names.add('get_student_progress');
    names.add('recommend_next_topic');
  }
  if (/mistake|wrong|fingerprint|error|careless|autopsy|weak/.test(lower)) {
    names.add('analyze_mistake_pattern');
  }
  if (/teach[- ]back|evaluate|grade explanation/.test(lower)) {
    names.add('evaluate_explanation');
  }
  if (/question|quiz|mcq|practice|test/.test(lower)) {
    names.add('generate_practice_questions');
    names.add('generate_quiz');
  }
  if (/summary|summarize|revision|notes|flashcard|chapter/.test(lower)) {
    names.add('get_chapter_content');
    names.add('generate_revision_notes');
  }
  if (/save|plan|bookmark|task|remind/.test(lower)) {
    names.add('save_learning_summary');
  }

  // Plain conceptual doubts ("Explain X...", "What is Y?") already receive top pgvector RAG chunks directly;
  // skipping unnecessary tool schemas avoids an extra slow CPU roundtrip.
  if (names.size === 0) {
    return [];
  }

  return AGENT_TOOL_DEFINITIONS.filter((t) => names.has(t.name));
}

const SearchCurriculumArgs = z.object({
  query: z.string().min(1).max(400),
  subject: z.string().max(100).optional(),
  chapter: z.string().max(160).optional(),
  limit: z.number().int().min(1).max(6).optional().default(4),
});

const ChapterContentArgs = z.object({
  subject: z.string().min(1).max(100),
  chapterTitle: z.string().max(180).optional(),
});

const RecommendArgs = z.object({
  subject: z.string().max(100).optional(),
});

const PracticeGenArgs = z.object({
  subject: z.string().min(1).max(100),
  difficulty: z.enum(['Easy', 'Medium', 'Challenge']).optional(),
  count: z.number().int().min(1).max(5).optional().default(3),
});

const QuizGenArgs = z.object({
  subject: z.string().min(1).max(100),
  chapter: z.string().max(180).optional(),
  count: z.number().int().min(1).max(5).optional().default(3),
});

const RevisionArgs = z.object({
  subject: z.string().min(1).max(100),
  chapter: z.string().max(180).optional(),
});

const SaveSummaryArgs = z.object({
  title: z.string().min(2).max(180),
  subject: z.string().min(1).max(100),
  due: z.string().max(60).optional().default('This Week'),
});

const EvaluateExplanationArgs = z.object({
  subject: z.string().min(1).max(120),
  chapter: z.string().min(1).max(200),
  concept: z.string().min(1).max(200),
  transcript: z.string().min(2).max(4000),
  language: z.enum(['EN', 'KN']).optional().default('EN'),
});

const AnalyzeMistakePatternArgs = z.object({
  subject: z.string().max(120).optional(),
});

export async function executeAgentTool(
  toolName: string,
  rawArgs: Record<string, unknown>,
  studentId: string,
  context: StudentAcademicContext
): Promise<Record<string, unknown>> {
  try {
    switch (toolName) {
      case 'get_student_context': {
        const ctx = await getStudentAcademicContext(studentId, {
          subject: context.activeSubject,
          chapter: context.activeChapter,
          topic: context.activeTopic,
          activity: context.activeActivity,
        });
        return { ok: true, data: ctx };
      }

      case 'search_curriculum': {
        const args = SearchCurriculumArgs.parse(rawArgs);
        const chunks = await retrieveCurriculumChunks({
          query: args.query,
          context,
          subjectOverride: args.subject,
          chapterOverride: args.chapter,
          limit: args.limit,
        });
        return {
          ok: true,
          count: chunks.length,
          chunks: chunks.map((c) => ({
            title: c.title,
            subject: c.subject,
            chapter: c.chapter,
            similarity: c.similarity,
            excerpt: c.content.slice(0, 700),
          })),
        };
      }

      case 'get_chapter_content': {
        const args = ChapterContentArgs.parse(rawArgs);
        const chapters = await prisma.chapter.findMany({
          where: {
            subject: {
              stage: { code: context.educationStage === 'early' ? 'school' : context.educationStage },
              name: { contains: args.subject, mode: 'insensitive' },
            },
            ...(args.chapterTitle
              ? { title: { contains: args.chapterTitle, mode: 'insensitive' } }
              : {}),
          },
          take: 3,
          orderBy: { number: 'asc' },
          include: {
            subject: { select: { name: true } },
            topics: { orderBy: { sortOrder: 'asc' } },
          },
        });
        return {
          ok: true,
          chapters: chapters.map((ch) => ({
            slug: ch.slug,
            subject: ch.subject.name,
            number: ch.number,
            title: ch.title,
            summary: ch.summary,
            textbookRef: ch.textbookRef,
            topics: ch.topics.map((t) => t.name),
            objectives: ch.objectives,
            keyConcepts: ch.keyConcepts,
          })),
        };
      }

      case 'get_student_progress': {
        const row = await prisma.student.findUniqueOrThrow({
          where: { id: studentId },
          include: { profile: true, preferences: true, progress: true },
        });
        return {
          ok: true,
          progress: {
            classLevel: row.preferences?.classLevel,
            xp: row.profile?.xp ?? 0,
            stars: row.profile?.stars ?? 0,
            streakDays: row.profile?.streakDays ?? 1,
            completedChaptersCount: ((row.progress?.completedChapterIds as string[]) || []).length,
            completedEarlyCount: ((row.progress?.completedEarlyIds as string[]) || []).length,
            quizScores: row.progress?.quizScores || {},
            totalStudyMinutes: Math.round((row.progress?.totalStudySeconds ?? 0) / 60),
          },
        };
      }

      case 'recommend_next_topic': {
        const args = RecommendArgs.parse(rawArgs);
        const prog = await prisma.studentProgress.findUnique({ where: { studentId } });
        const completedSlugs = new Set((prog?.completedChapterIds as string[]) || []);
        const quizScores = (prog?.quizScores as Record<string, number>) || {};

        if (context.educationStage === 'early') {
          const completedEarly = new Set((prog?.completedEarlyIds as string[]) || []);
          const nextActivity = await prisma.learningActivity.findFirst({
            where: args.subject ? { category: { contains: args.subject, mode: 'insensitive' } } : undefined,
          });
          return {
            ok: true,
            stage: 'early',
            completedCount: completedEarly.size,
            recommendedActivity: nextActivity
              ? { title: nextActivity.title, category: nextActivity.category, subtitle: nextActivity.subtitle }
              : null,
          };
        }

        const chapters = await prisma.chapter.findMany({
          where: {
            subject: {
              stage: { code: context.educationStage },
              ...(context.educationStage === 'puc' && context.stream
                ? { stream: { code: context.stream } }
                : {}),
              ...(args.subject ? { name: { contains: args.subject, mode: 'insensitive' } } : {}),
            },
          },
          orderBy: [{ number: 'asc' }],
          take: 25,
          include: { subject: { select: { name: true } }, topics: true },
        });

        const lowScoreChapter = chapters.find(
          (ch) => quizScores[ch.slug] !== undefined && quizScores[ch.slug] < 70
        );
        const nextUnfinished = chapters.find((ch) => !completedSlugs.has(ch.slug));

        return {
          ok: true,
          needsRevision: lowScoreChapter
            ? {
                subject: lowScoreChapter.subject.name,
                chapter: lowScoreChapter.title,
                bestScore: quizScores[lowScoreChapter.slug],
              }
            : null,
          recommendedNext: nextUnfinished
            ? {
                subject: nextUnfinished.subject.name,
                chapter: nextUnfinished.title,
                topics: nextUnfinished.topics.map((t) => t.name),
              }
            : null,
        };
      }

      case 'generate_practice_questions': {
        const args = PracticeGenArgs.parse(rawArgs);
        const questions = await prisma.question.findMany({
          where: {
            bankMode: 'practice',
            ...(context.educationStage === 'school' ? { classLabel: context.classLevel } : {}),
            subjectName: { contains: args.subject, mode: 'insensitive' },
            ...(args.difficulty ? { difficulty: args.difficulty } : {}),
          },
          take: args.count,
          include: { options: { orderBy: { optionIndex: 'asc' } }, explanation: true },
        });
        return {
          ok: true,
          classLevel: context.classLevel,
          referencePracticeQuestions: questions.map((q) => ({
            code: q.externalCode,
            topic: q.topicName,
            difficulty: q.difficulty,
            question: q.prompt,
            options: q.options.map((o) => o.optionText),
            answer: q.options.find((o) => o.isCorrect)?.optionText,
            explanation: q.explanation?.text,
          })),
        };
      }

      case 'generate_quiz': {
        const args = QuizGenArgs.parse(rawArgs);
        const questions = await prisma.question.findMany({
          where: {
            bankMode: context.educationStage === 'puc' ? 'omr' : 'quiz',
            ...(context.educationStage === 'school' ? { classLabel: context.classLevel } : {}),
            subjectName: { contains: args.subject, mode: 'insensitive' },
          },
          take: args.count,
          include: { options: { orderBy: { optionIndex: 'asc' } }, explanation: true },
        });
        return {
          ok: true,
          classLevel: context.classLevel,
          referenceQuizQuestions: questions.map((q) => ({
            code: q.externalCode,
            question: q.prompt,
            options: q.options.map((o) => o.optionText),
            answer: q.options.find((o) => o.isCorrect)?.optionText,
            explanation: q.explanation?.text,
          })),
        };
      }

      case 'generate_revision_notes': {
        const args = RevisionArgs.parse(rawArgs);
        const chunks = await retrieveCurriculumChunks({
          query: `${args.subject} ${args.chapter || ''} summary definitions formulas`,
          context,
          subjectOverride: args.subject,
          chapterOverride: args.chapter,
          limit: 4,
        });
        return {
          ok: true,
          notesSources: chunks.map((c) => ({
            title: c.title,
            chapter: c.chapter,
            content: c.content,
          })),
        };
      }

      case 'save_learning_summary': {
        const args = SaveSummaryArgs.parse(rawArgs);
        const createdTask = await prisma.studentTask.create({
          data: {
            studentId,
            title: args.title,
            subject: args.subject,
            due: args.due,
            completed: false,
          },
        });
        return {
          ok: true,
          savedTaskId: createdTask.id,
          title: createdTask.title,
          subject: createdTask.subject,
          due: createdTask.due,
        };
      }

      case 'evaluate_explanation': {
        const args = EvaluateExplanationArgs.parse(rawArgs);
        const chunks = await retrieveCurriculumChunks({
          query: `${args.subject} ${args.chapter} ${args.concept}`,
          context,
          subjectOverride: args.subject,
          chapterOverride: args.chapter,
          limit: 3,
        });
        const evalRes = await evaluateTeachBackExplanation({
          classLevel: context.classLevel,
          subject: args.subject,
          chapter: args.chapter,
          concept: args.concept,
          language: args.language,
          studentTranscript: args.transcript,
          syllabusSnippets: chunks.map((c) => c.content),
        });
        return { ok: true, ...evalRes.evaluation, usedFallback: evalRes.usedFallback };
      }

      case 'analyze_mistake_pattern': {
        const args = AnalyzeMistakePatternArgs.parse(rawArgs);
        const [fp, plan] = await Promise.all([
          getMistakeFingerprintSummary(studentId, args.subject),
          getMistakeRevisionPlan(studentId),
        ]);
        return {
          ok: true,
          totalMistakes: fp.totalMistakes,
          dominantCategory: fp.dominantCategory,
          countsByCategory: fp.fingerprint.countsByCategory,
          topWeakTopics: fp.fingerprint.topWeakTopics,
          summaryText: fp.summaryText,
          planSteps: plan.planSteps.slice(0, 3),
        };
      }

      default:
        return { ok: false, error: `Unknown tool "${toolName}"` };
    }
  } catch (err) {
    return {
      ok: false,
      error: `Tool "${toolName}" validation/execution failed: ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }
}
