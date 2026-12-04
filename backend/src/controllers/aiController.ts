import { NextFunction, Request, Response } from 'express';
import { prisma } from '../database/prismaClient.js';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import {
  explainConceptWithRag,
  generateClassQuestionsWithRag,
  handleStudentAiChat,
  summarizeChapterWithRag,
} from '../agents/tutorAgent.js';
import { checkLlmAvailability, getLlmHealthSnapshot } from '../services/llmService.js';
import { ingestCurriculumDocument } from '../services/ragIngestionService.js';
import { retrieveCurriculumChunks } from '../rag/retriever.js';
import { getStudentAcademicContext } from '../services/studentService.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { initSseResponse, writeSseEvent } from '../utils/sseHelper.js';

export async function aiHealthController(req: Request, res: Response, next: NextFunction) {
  try {
    const probe = req.query.probe === 'false' ? false : true;
    const health = await getLlmHealthSnapshot(probe);
    res.json({ success: true, data: health });
  } catch (err) {
    next(err);
  }
}

export async function aiStatusController(_req: Request, res: Response, next: NextFunction) {
  try {
    const status = await checkLlmAvailability();
    const docsCount = await prisma.curriculumDocument.count();
    const chunksCount = await prisma.documentChunk.count();
    res.json({
      success: true,
      data: {
        ...status,
        rag: {
          documentsIndexed: docsCount,
          chunksIndexed: chunksCount,
          vectorStore: 'postgresql-pgvector',
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

function extractChatAttachment(req: RequestWithStudent) {
  const uploadedFile = (req as RequestWithStudent & { file?: Express.Multer.File }).file;
  let attachmentText = req.body.attachmentText as string | undefined;
  let attachmentName = req.body.attachmentName as string | undefined;

  if (uploadedFile) {
    attachmentName = uploadedFile.originalname;
    if (
      uploadedFile.mimetype.startsWith('text/') ||
      /\.(txt|md|csv)$/i.test(uploadedFile.originalname)
    ) {
      attachmentText = uploadedFile.buffer.toString('utf8').slice(0, 4000);
    } else {
      attachmentText = `[Uploaded binary file: ${uploadedFile.originalname} (${uploadedFile.mimetype}, ${Math.round(
        uploadedFile.size / 1024
      )} KB). Answer based on student question; explain clearly if visual OCR is not enabled on the active text LLM.]`;
    }
  }
  return { attachmentText, attachmentName };
}

export async function aiChatController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const { attachmentText, attachmentName } = extractChatAttachment(req);

    const result = await handleStudentAiChat({
      studentId: req.student!.id,
      conversationId: req.body.conversationId,
      message: req.body.message,
      attachmentText,
      attachmentName,
      context: req.body.context,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function aiChatStreamController(req: RequestWithStudent, res: Response) {
  const { attachmentText, attachmentName } = extractChatAttachment(req);
  initSseResponse(res);
  try {
    const result = await handleStudentAiChat(
      {
        studentId: req.student!.id,
        conversationId: req.body.conversationId,
        message: req.body.message,
        attachmentText,
        attachmentName,
        context: req.body.context,
      },
      {
        onMeta: (meta) => writeSseEvent(res, 'meta', meta),
        onStatus: (status) => writeSseEvent(res, 'status', status),
        onToken: (delta) => writeSseEvent(res, 'token', { delta }),
      }
    );
    writeSseEvent(res, 'done', result);
  } catch (err) {
    writeSseEvent(res, 'error', {
      message: err instanceof Error ? err.message : 'Unable to complete AI tutoring response.',
    });
  } finally {
    res.end();
  }
}

export async function listConversationsController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    // Auto-purge expired conversations per data retention control
    await prisma.aIConversation.deleteMany({
      where: {
        studentId: req.student!.id,
        retentionUntil: { lt: new Date() },
      },
    });

    const conversations = await prisma.aIConversation.findMany({
      where: { studentId: req.student!.id },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      include: {
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        _count: { select: { messages: true } },
      },
    });
    res.json({ success: true, data: conversations });
  } catch (err) {
    next(err);
  }
}

export async function getConversationController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const convId = String(req.params.id);
    const conv = await prisma.aIConversation.findUnique({
      where: { id: convId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conv) throw new NotFoundError('Conversation not found');
    if (conv.studentId !== req.student!.id) {
      throw new ForbiddenError('Cannot view another student conversation');
    }
    res.json({ success: true, data: conv });
  } catch (err) {
    next(err);
  }
}

export async function deleteConversationController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const convId = String(req.params.id);
    const conv = await prisma.aIConversation.findUnique({
      where: { id: convId },
      select: { id: true, studentId: true },
    });
    if (!conv) throw new NotFoundError('Conversation not found');
    if (conv.studentId !== req.student!.id) {
      throw new ForbiddenError('Cannot delete another student conversation');
    }
    await prisma.aIConversation.delete({ where: { id: conv.id } });
    res.json({ success: true, data: { deleted: true, id: conv.id } });
  } catch (err) {
    next(err);
  }
}

export async function aiExplainController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await explainConceptWithRag({
      studentId: req.student!.id,
      concept: req.body.concept,
      depth: req.body.depth,
      context: req.body.context,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function aiGenerateQuestionsController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await generateClassQuestionsWithRag({
      studentId: req.student!.id,
      subject: req.body.subject,
      chapter: req.body.chapter,
      topic: req.body.topic,
      questionType: req.body.questionType,
      difficulty: req.body.difficulty,
      count: req.body.count,
      language: req.body.language,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function aiSummarizeController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await summarizeChapterWithRag({
      studentId: req.student!.id,
      subject: req.body.subject,
      chapter: req.body.chapter,
      includeFlashcards: req.body.includeFlashcards,
      language: req.body.language,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function ingestDocumentController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await ingestCurriculumDocument(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function searchRagController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const q = String(req.query.q || '').trim();
    const subject = typeof req.query.subject === 'string' ? req.query.subject : undefined;
    const chapter = typeof req.query.chapter === 'string' ? req.query.chapter : undefined;
    const ctx = await getStudentAcademicContext(req.student!.id, { subject, chapter });
    const chunks = await retrieveCurriculumChunks({
      query: q || ctx.activeSubject || 'overview',
      context: ctx,
      subjectOverride: subject,
      chapterOverride: chapter,
    });
    res.json({ success: true, data: chunks });
  } catch (err) {
    next(err);
  }
}
