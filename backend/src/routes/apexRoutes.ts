import { Router } from 'express';
import {
  apexDiagnoseController,
  apexEvaluateController,
  apexHistoryController,
  apexReteachController,
  apexStartController,
} from '../controllers/apexController.js';
import { validateBody, validateQuery } from '../middleware/validateRequest.js';
import {
  ApexDiagnoseSchema,
  ApexEvaluateSchema,
  ApexHistoryQuerySchema,
  ApexReteachSchema,
  ApexStartSchema,
} from '../validators/apexValidators.js';

export const apexRouter = Router();

apexRouter.post('/start', validateBody(ApexStartSchema), apexStartController);
apexRouter.post('/diagnose', validateBody(ApexDiagnoseSchema), apexDiagnoseController);
apexRouter.post('/reteach', validateBody(ApexReteachSchema), apexReteachController);
apexRouter.post('/evaluate', validateBody(ApexEvaluateSchema), apexEvaluateController);
apexRouter.get('/history', validateQuery(ApexHistoryQuerySchema), apexHistoryController);
