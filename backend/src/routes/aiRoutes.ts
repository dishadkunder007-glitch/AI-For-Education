import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import {
  aiChatController,
  aiChatStreamController,
  aiExplainController,
  aiGenerateQuestionsController,
  aiHealthController,
  aiStatusController,
  aiSummarizeController,
  deleteConversationController,
  getConversationController,
  ingestDocumentController,
  listConversationsController,
  searchRagController,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateRequest.js';
import { teachBackRouter } from './teachBackRoutes.js';
import { mistakeRouter } from './mistakeRoutes.js';
import { apexRouter } from './apexRoutes.js';
import {
  AiChatSchema,
  AiExplainSchema,
  AiGenerateQuestionsSchema,
  AiSummarizeSchema,
  IngestDocumentSchema,
} from '../validators/aiValidators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxAttachmentBytes },
});

export const aiRouter = Router();

aiRouter.get('/status', aiStatusController);
aiRouter.get('/health', aiHealthController);

aiRouter.use(requireAuth, aiRateLimiter);

const parseContextJson = (req: { body: Record<string, unknown> }, _res: unknown, next: () => void) => {
  if (typeof req.body.context === 'string') {
    try {
      req.body.context = JSON.parse(req.body.context);
    } catch {
      delete req.body.context;
    }
  }
  next();
};

aiRouter.post('/chat', upload.single('attachment'), parseContextJson, validateBody(AiChatSchema), aiChatController);
aiRouter.post('/chat/stream', upload.single('attachment'), parseContextJson, validateBody(AiChatSchema), aiChatStreamController);

aiRouter.get('/conversations', listConversationsController);
aiRouter.get('/conversations/:id', getConversationController);
aiRouter.delete('/conversations/:id', deleteConversationController);

aiRouter.post('/explain', validateBody(AiExplainSchema), aiExplainController);
aiRouter.post(
  '/generate-questions',
  validateBody(AiGenerateQuestionsSchema),
  aiGenerateQuestionsController
);
aiRouter.post('/summarize', validateBody(AiSummarizeSchema), aiSummarizeController);
aiRouter.post('/documents/ingest', validateBody(IngestDocumentSchema), ingestDocumentController);
aiRouter.get('/search', searchRagController);
aiRouter.use('/teach-back', teachBackRouter);
aiRouter.use('/apex', apexRouter);
aiRouter.use('/mistakes', mistakeRouter);
