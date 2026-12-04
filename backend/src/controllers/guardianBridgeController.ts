import { NextFunction, Response } from 'express';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import { getGuardianLearningSummary } from '../services/mistakeAutopsyService.js';
import { getGuardianWeeklyReport } from '../services/guardianBridgeService.js';

export async function getGuardianSummaryController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await getGuardianLearningSummary(req.student!.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getGuardianWeeklyReportController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const lang = req.query.lang === 'KN' ? 'KN' : 'EN';
    const enrich = String(req.query.enrich) === 'false' ? false : true;
    const result = await getGuardianWeeklyReport(req.student!.id, { lang, enrich });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
