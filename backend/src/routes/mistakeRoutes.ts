import { Router } from 'express';
import {
  analyzeMistakesController,
  mistakeFingerprintController,
  mistakeHistoryController,
  mistakeRevisionPlanController,
} from '../controllers/mistakeController.js';
import { validateBody, validateQuery } from '../middleware/validateRequest.js';
import {
  AnalyzeMistakesSchema,
  MistakeHistoryQuerySchema,
} from '../validators/teachBackMistakeValidators.js';

export const mistakeRouter = Router();

mistakeRouter.post('/analyze', validateBody(AnalyzeMistakesSchema), analyzeMistakesController);
mistakeRouter.get('/fingerprint', mistakeFingerprintController);
mistakeRouter.get('/history', validateQuery(MistakeHistoryQuerySchema), mistakeHistoryController);
mistakeRouter.get('/revision-plan', mistakeRevisionPlanController);
