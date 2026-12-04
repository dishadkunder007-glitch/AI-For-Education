import { Router } from 'express';
import {
  getChaptersController,
  getClassesController,
  getSubjectsController,
  getTopicsController,
} from '../controllers/curriculumController.js';

export const curriculumRouter = Router();

curriculumRouter.get('/classes', getClassesController);
curriculumRouter.get('/subjects', getSubjectsController);
curriculumRouter.get('/chapters', getChaptersController);
curriculumRouter.get('/topics', getTopicsController);
