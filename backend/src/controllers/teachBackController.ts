import { NextFunction, Response } from 'express';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import {
  finishTeachBackSession,
  getTeachBackHistory,
  postTeachBackMessage,
  startTeachBackSession,
} from '../services/teachBackService.js';
import { initSseResponse, writeSseEvent } from '../utils/sseHelper.js';

export async function startTeachBackController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await startTeachBackSession(req.student!.id, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function startTeachBackStreamController(req: RequestWithStudent, res: Response) {
  initSseResponse(res);
  try {
    const result = await startTeachBackSession(req.student!.id, req.body, {
      onMeta: (meta) => writeSseEvent(res, 'meta', meta),
      onToken: (delta) => writeSseEvent(res, 'token', { delta }),
    });
    writeSseEvent(res, 'done', result);
  } catch (err) {
    writeSseEvent(res, 'error', {
      message: err instanceof Error ? err.message : 'Could not start Teach-Back stream',
    });
  } finally {
    res.end();
  }
}

export async function teachBackMessageController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const sessionId = String(req.params.sessionId);
    const result = await postTeachBackMessage(req.student!.id, sessionId, req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function teachBackMessageStreamController(req: RequestWithStudent, res: Response) {
  initSseResponse(res);
  try {
    const sessionId = String(req.params.sessionId);
    const result = await postTeachBackMessage(req.student!.id, sessionId, req.body, {
      onMeta: (meta) => writeSseEvent(res, 'meta', meta),
      onToken: (delta) => writeSseEvent(res, 'token', { delta }),
    });
    writeSseEvent(res, 'done', result);
  } catch (err) {
    writeSseEvent(res, 'error', {
      message: err instanceof Error ? err.message : 'Unable to stream response',
    });
  } finally {
    res.end();
  }
}

export async function finishTeachBackController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const sessionId = String(req.params.sessionId);
    const result = await finishTeachBackSession(req.student!.id, sessionId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function finishTeachBackStreamController(req: RequestWithStudent, res: Response) {
  initSseResponse(res);
  try {
    const sessionId = String(req.params.sessionId);
    const result = await finishTeachBackSession(req.student!.id, sessionId, (stage) => {
      writeSseEvent(res, 'status', stage);
    });
    writeSseEvent(res, 'done', result);
  } catch (err) {
    writeSseEvent(res, 'error', {
      message: err instanceof Error ? err.message : 'Evaluation failed',
    });
  } finally {
    res.end();
  }
}

export async function teachBackHistoryController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);
    const result = await getTeachBackHistory(req.student!.id, page, limit);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
