import { Router } from 'express';
import {
  finishTeachBackController,
  finishTeachBackStreamController,
  startTeachBackController,
  startTeachBackStreamController,
  teachBackHistoryController,
  teachBackMessageController,
  teachBackMessageStreamController,
} from '../controllers/teachBackController.js';
import { validateBody, validateQuery } from '../middleware/validateRequest.js';
import {
  StartTeachBackSchema,
  TeachBackHistoryQuerySchema,
  TeachBackMessageSchema,
} from '../validators/teachBackMistakeValidators.js';

export const teachBackRouter = Router();

teachBackRouter.post('/start', validateBody(StartTeachBackSchema), startTeachBackController);
teachBackRouter.post('/start/stream', validateBody(StartTeachBackSchema), startTeachBackStreamController);
teachBackRouter.post(
  '/:sessionId/message',
  validateBody(TeachBackMessageSchema),
  teachBackMessageController
);
teachBackRouter.post(
  '/:sessionId/message/stream',
  validateBody(TeachBackMessageSchema),
  teachBackMessageStreamController
);
teachBackRouter.post('/:sessionId/finish', finishTeachBackController);
teachBackRouter.post('/:sessionId/finish/stream', finishTeachBackStreamController);
teachBackRouter.get(
  '/history',
  validateQuery(TeachBackHistoryQuerySchema),
  teachBackHistoryController
);
