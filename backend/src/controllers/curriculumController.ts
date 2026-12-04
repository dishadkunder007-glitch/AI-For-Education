import { NextFunction, Request, Response } from 'express';
import {
  listChapters,
  listClasses,
  listOmrTests,
  listQuestions,
  listSubjects,
  listTopics,
} from '../services/curriculumService.js';

export async function getClassesController(req: Request, res: Response, next: NextFunction) {
  try {
    const stage = typeof req.query.stage === 'string' ? req.query.stage : undefined;
    const rows = await listClasses(stage);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getSubjectsController(req: Request, res: Response, next: NextFunction) {
  try {
    const stageCode = typeof req.query.stage === 'string' ? req.query.stage : undefined;
    const streamCode = typeof req.query.stream === 'string' ? req.query.stream : undefined;
    const rows = await listSubjects({ stageCode, streamCode });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getChaptersController(req: Request, res: Response, next: NextFunction) {
  try {
    const subjectSlug = typeof req.query.subject === 'string' ? req.query.subject : undefined;
    const rows = await listChapters(subjectSlug);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getTopicsController(req: Request, res: Response, next: NextFunction) {
  try {
    const chapterSlug = typeof req.query.chapter === 'string' ? req.query.chapter : undefined;
    const rows = await listTopics(chapterSlug);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getQuestionsController(req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await listQuestions({
      bankMode: typeof req.query.bank === 'string' ? req.query.bank : undefined,
      classLabel: typeof req.query.classLevel === 'string' ? req.query.classLevel : undefined,
      subjectName: typeof req.query.subject === 'string' ? req.query.subject : undefined,
      difficulty: typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined,
      stream: typeof req.query.stream === 'string' ? req.query.stream : undefined,
      limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 100,
    });
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getOmrController(req: Request, res: Response, next: NextFunction) {
  try {
    const stream = typeof req.query.stream === 'string' ? req.query.stream : undefined;
    const combo = typeof req.query.scienceCombo === 'string' ? req.query.scienceCombo : undefined;
    const rows = await listOmrTests(stream, combo);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}
