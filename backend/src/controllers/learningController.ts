import { NextFunction, Request, Response } from 'express';
import { prisma } from '../database/prismaClient.js';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import {
  claimBatchQuestionRewards,
  completeChapterAndRecordQuiz,
  completeEarlyActivity,
  recordStudySession,
  submitMockTest,
  submitOmrExam,
} from '../services/learningService.js';
import { getStudentBundleById } from '../services/authService.js';

export async function listActivitiesController(_req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await prisma.learningActivity.findMany({ orderBy: { category: 'asc' } });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function listRhymesController(_req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await prisma.nurseryRhyme.findMany({ orderBy: { title: 'asc' } });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function completeActivityController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await completeEarlyActivity(
      req.student!.id,
      req.body.activityId,
      req.body.starsEarned
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function claimRewardsController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const outcome = await claimBatchQuestionRewards(
      req.student!.id,
      req.body.items,
      req.body.label
    );
    const bundle = await getStudentBundleById(req.student!.id);
    res.json({ success: true, data: { outcome, ...bundle } });
  } catch (err) {
    next(err);
  }
}

export async function completeChapterController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await completeChapterAndRecordQuiz(req.student!.id, {
      chapterSlug: req.body.chapterId,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function submitQuizController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await completeChapterAndRecordQuiz(req.student!.id, {
      chapterSlug: req.body.chapterId,
      subjectName: req.body.subjectName,
      scorePct: req.body.scorePct,
      correctCount: req.body.correctCount,
      totalCount: req.body.totalCount,
      roadmapKey: req.body.roadmapKey,
      answers: req.body.answers,
      wrongQuestions: req.body.wrongQuestions,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function submitMockController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await submitMockTest(req.student!.id, req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function submitOmrController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await submitOmrExam(req.student!.id, req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function recordStudySessionController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await recordStudySession(
      req.student!.id,
      req.body.subjectName,
      req.body.activeSeconds
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function toggleBookmarkController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const prog = await prisma.studentProgress.findUniqueOrThrow({
      where: { studentId: req.student!.id },
    });
    const list = (prog.bookmarkedResourceIds as string[]) || [];
    const resourceId = req.body.resourceId;
    const nextList = list.includes(resourceId)
      ? list.filter((x) => x !== resourceId)
      : [...list, resourceId];

    await prisma.studentProgress.update({
      where: { studentId: req.student!.id },
      data: { bookmarkedResourceIds: nextList },
    });
    const bundle = await getStudentBundleById(req.student!.id);
    res.json({ success: true, data: bundle });
  } catch (err) {
    next(err);
  }
}
