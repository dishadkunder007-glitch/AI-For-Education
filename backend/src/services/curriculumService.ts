import { prisma } from '../database/prismaClient.js';

export async function listClasses(stageCode?: string) {
  return prisma.class.findMany({
    where: stageCode ? { stage: { code: stageCode } } : undefined,
    orderBy: { sortOrder: 'asc' },
    include: { stage: { select: { code: true, name: true } } },
  });
}

export async function listSubjects(params: { stageCode?: string; streamCode?: string }) {
  return prisma.subject.findMany({
    where: {
      ...(params.stageCode ? { stage: { code: params.stageCode } } : {}),
      ...(params.streamCode ? { stream: { code: params.streamCode } } : {}),
    },
    include: {
      stage: { select: { code: true, name: true } },
      stream: { select: { code: true, name: true } },
      _count: { select: { chapters: true, questions: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function listChapters(subjectSlug?: string) {
  return prisma.chapter.findMany({
    where: subjectSlug ? { subject: { slug: subjectSlug } } : undefined,
    orderBy: [{ subjectId: 'asc' }, { number: 'asc' }],
    include: {
      subject: { select: { slug: true, name: true } },
      topics: { orderBy: { sortOrder: 'asc' } },
    },
  });
}

export async function listTopics(chapterSlug?: string) {
  return prisma.topic.findMany({
    where: chapterSlug ? { chapter: { slug: chapterSlug } } : undefined,
    orderBy: { sortOrder: 'asc' },
    include: { chapter: { select: { slug: true, title: true } } },
  });
}

export async function listQuestions(params: {
  bankMode?: string;
  classLabel?: string;
  subjectName?: string;
  difficulty?: string;
  stream?: string;
  limit?: number;
}) {
  return prisma.question.findMany({
    where: {
      ...(params.bankMode ? { bankMode: params.bankMode } : {}),
      ...(params.classLabel ? { classLabel: params.classLabel } : {}),
      ...(params.subjectName ? { subjectName: params.subjectName } : {}),
      ...(params.difficulty ? { difficulty: params.difficulty } : {}),
      ...(params.stream ? { topicName: params.stream } : {}),
    },
    take: params.limit ?? 100,
    orderBy: { externalCode: 'asc' },
    include: {
      options: { orderBy: { optionIndex: 'asc' } },
      explanation: true,
    },
  });
}

export async function listOmrTests(stream?: string, scienceCombo?: string) {
  return prisma.oMRTest.findMany({
    where: {
      ...(stream ? { stream } : {}),
      ...(scienceCombo ? { scienceCombo } : {}),
    },
    include: {
      questions: {
        orderBy: { orderIndex: 'asc' },
        include: {
          question: {
            include: {
              options: { orderBy: { optionIndex: 'asc' } },
              explanation: true,
            },
          },
        },
      },
    },
  });
}
