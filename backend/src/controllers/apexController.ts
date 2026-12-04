import { NextFunction, Response } from 'express';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import {
  evaluateApexUnderstanding,
  getApexMasteryHistory,
  reteachApexConcept,
  startApexCheck,
  submitApexDiagnosis,
} from '../services/apexService.js';

export async function apexStartController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await startApexCheck(req.student!.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function apexDiagnoseController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await submitApexDiagnosis(req.student!.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function apexReteachController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await reteachApexConcept(req.student!.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function apexEvaluateController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await evaluateApexUnderstanding(req.student!.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function apexHistoryController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getApexMasteryHistory(req.student!.id, {
      subject: typeof req.query.subject === 'string' ? req.query.subject : undefined,
      chapterId: typeof req.query.chapterId === 'string' ? req.query.chapterId : undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
