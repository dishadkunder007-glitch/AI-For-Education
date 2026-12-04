import { NextFunction, Response } from 'express';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import {
  analyzeQuizAttemptMistakes,
  getMistakeFingerprintSummary,
  getMistakeHistory,
  getMistakeRevisionPlan,
} from '../services/mistakeAutopsyService.js';

export async function analyzeMistakesController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await analyzeQuizAttemptMistakes(req.student!.id, req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function mistakeFingerprintController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const subject = typeof req.query.subject === 'string' ? req.query.subject : undefined;
    const result = await getMistakeFingerprintSummary(req.student!.id, subject);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function mistakeHistoryController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 15);
    const subject = typeof req.query.subject === 'string' ? req.query.subject : undefined;
    const result = await getMistakeHistory(req.student!.id, { page, limit, subject });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function mistakeRevisionPlanController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await getMistakeRevisionPlan(req.student!.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
