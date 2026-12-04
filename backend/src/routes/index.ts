import { Router } from 'express';
import { authRouter } from './authRoutes.js';
import { studentRouter } from './studentRoutes.js';
import { curriculumRouter } from './curriculumRoutes.js';
import { learningRouter } from './learningRoutes.js';
import { aiRouter } from './aiRoutes.js';
import { prisma } from '../database/prismaClient.js';
import { checkLlmAvailability } from '../services/llmService.js';

export const apiRouter = Router();

apiRouter.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
    const llm = await checkLlmAvailability();
    res.json({
      success: true,
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: 'connected',
        llm,
      },
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      error: {
        code: 'HEALTHCHECK_FAILED',
        message: err instanceof Error ? err.message : 'Database unavailable',
      },
    });
  }
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/students', studentRouter);
apiRouter.use('/curriculum', curriculumRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/', learningRouter);
