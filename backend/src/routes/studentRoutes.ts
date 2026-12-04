import { Router } from 'express';
import {
  createCalendarEventController,
  createTaskController,
  getLeaderboardController,
  getProfileController,
  getProgressController,
  toggleCalendarEventController,
  toggleTaskController,
  updatePreferencesController,
  updateProfileController,
} from '../controllers/studentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getGuardianSummaryController,
  getGuardianWeeklyReportController,
} from '../controllers/guardianBridgeController.js';
import { validateBody, validateQuery } from '../middleware/validateRequest.js';
import { UpdatePreferencesSchema, UpdateProfileSchema } from '../validators/authValidators.js';
import { CreateCalendarEventSchema, CreateTaskSchema } from '../validators/learningValidators.js';
import { GuardianWeeklyReportQuerySchema } from '../validators/teachBackMistakeValidators.js';

export const studentRouter = Router();

studentRouter.use(requireAuth);
studentRouter.get('/profile', getProfileController);
studentRouter.patch('/profile', validateBody(UpdateProfileSchema), updateProfileController);
studentRouter.patch(
  '/preferences',
  validateBody(UpdatePreferencesSchema),
  updatePreferencesController
);
studentRouter.get('/progress', getProgressController);
studentRouter.get('/leaderboard', getLeaderboardController);
studentRouter.post('/tasks', validateBody(CreateTaskSchema), createTaskController);
studentRouter.patch('/tasks/:id/toggle', toggleTaskController);
studentRouter.post(
  '/calendar',
  validateBody(CreateCalendarEventSchema),
  createCalendarEventController
);
studentRouter.patch('/calendar/:id/toggle', toggleCalendarEventController);
studentRouter.get('/guardian-summary', getGuardianSummaryController);
studentRouter.get(
  '/guardian-weekly-report',
  validateQuery(GuardianWeeklyReportQuerySchema),
  getGuardianWeeklyReportController
);
