import { Router } from 'express';
import {
  claimRewardsController,
  completeActivityController,
  completeChapterController,
  listActivitiesController,
  listRhymesController,
  recordStudySessionController,
  submitMockController,
  submitOmrController,
  submitQuizController,
  toggleBookmarkController,
} from '../controllers/learningController.js';
import { getProgressController } from '../controllers/studentController.js';
import {
  getOmrController,
  getQuestionsController,
} from '../controllers/curriculumController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateRequest.js';
import {
  ChapterCompleteSchema,
  ChapterQuizSubmitSchema,
  CompleteActivitySchema,
  MockSubmitSchema,
  OmrSubmitSchema,
  RewardBatchSchema,
  StudySessionSchema,
  ToggleBookmarkSchema,
} from '../validators/learningValidators.js';

export const learningRouter = Router();

// Public catalog endpoints
learningRouter.get('/questions', getQuestionsController);
learningRouter.get('/practice', (req, res, next) => {
  req.query.bank = 'practice';
  return getQuestionsController(req, res, next);
});
learningRouter.get('/quizzes', (req, res, next) => {
  req.query.bank = 'quiz';
  return getQuestionsController(req, res, next);
});
learningRouter.get('/mock-tests', (req, res, next) => {
  req.query.bank = 'mock';
  return getQuestionsController(req, res, next);
});
learningRouter.get('/omr', getOmrController);
learningRouter.get('/activities', listActivitiesController);
learningRouter.get('/rhymes', listRhymesController);

// Authenticated student progress & assessment submissions
learningRouter.get('/progress', requireAuth, getProgressController);
learningRouter.post(
  '/activities/complete',
  requireAuth,
  validateBody(CompleteActivitySchema),
  completeActivityController
);
learningRouter.post(
  '/rewards/claim',
  requireAuth,
  validateBody(RewardBatchSchema),
  claimRewardsController
);
learningRouter.post(
  '/progress/chapters/complete',
  requireAuth,
  validateBody(ChapterCompleteSchema),
  completeChapterController
);
learningRouter.post(
  '/quizzes/submit',
  requireAuth,
  validateBody(ChapterQuizSubmitSchema),
  submitQuizController
);
learningRouter.post(
  '/mock-tests/submit',
  requireAuth,
  validateBody(MockSubmitSchema),
  submitMockController
);
learningRouter.post(
  '/omr/submit',
  requireAuth,
  validateBody(OmrSubmitSchema),
  submitOmrController
);
learningRouter.post(
  '/study-sessions',
  requireAuth,
  validateBody(StudySessionSchema),
  recordStudySessionController
);
learningRouter.post(
  '/bookmarks/toggle',
  requireAuth,
  validateBody(ToggleBookmarkSchema),
  toggleBookmarkController
);
