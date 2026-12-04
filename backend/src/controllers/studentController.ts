import { NextFunction, Response } from 'express';
import { RequestWithStudent } from '../middleware/authMiddleware.js';
import { getStudentBundleById } from '../services/authService.js';
import {
  getPrivacySafeLeaderboard,
  updateStudentPreferences,
  updateStudentProfile,
} from '../services/studentService.js';
import { prisma } from '../database/prismaClient.js';
import { NotFoundError } from '../utils/errors.js';

export async function getProfileController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const bundle = await getStudentBundleById(req.student!.id);
    res.json({ success: true, data: bundle.student });
  } catch (err) {
    next(err);
  }
}

export async function updateProfileController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const bundle = await updateStudentProfile(req.student!.id, req.body);
    res.json({ success: true, data: bundle });
  } catch (err) {
    next(err);
  }
}

export async function updatePreferencesController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const bundle = await updateStudentPreferences(req.student!.id, req.body);
    res.json({ success: true, data: bundle });
  } catch (err) {
    next(err);
  }
}

export async function getProgressController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const bundle = await getStudentBundleById(req.student!.id);
    res.json({ success: true, data: bundle });
  } catch (err) {
    next(err);
  }
}

export async function getLeaderboardController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const classLevel =
      typeof req.query.classLevel === 'string' ? req.query.classLevel : undefined;
    const leaders = await getPrivacySafeLeaderboard(classLevel);
    res.json({ success: true, data: leaders });
  } catch (err) {
    next(err);
  }
}

export async function createTaskController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const task = await prisma.studentTask.create({
      data: {
        studentId: req.student!.id,
        title: req.body.title,
        subject: req.body.subject,
        due: req.body.due,
        completed: false,
      },
    });
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

export async function toggleTaskController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const taskId = String(req.params.id);
    const task = await prisma.studentTask.findFirst({
      where: { id: taskId, studentId: req.student!.id },
    });
    if (!task) throw new NotFoundError('Study task not found');
    const updated = await prisma.studentTask.update({
      where: { id: task.id },
      data: { completed: !task.completed },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function createCalendarEventController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const ev = await prisma.studentCalendarEvent.create({
      data: {
        studentId: req.student!.id,
        date: req.body.date,
        title: req.body.title,
        eventType: req.body.type,
        subject: req.body.subject,
        completed: false,
      },
    });
    res.status(201).json({ success: true, data: ev });
  } catch (err) {
    next(err);
  }
}

export async function toggleCalendarEventController(
  req: RequestWithStudent,
  res: Response,
  next: NextFunction
) {
  try {
    const eventId = String(req.params.id);
    const ev = await prisma.studentCalendarEvent.findFirst({
      where: { id: eventId, studentId: req.student!.id },
    });
    if (!ev) throw new NotFoundError('Calendar event not found');
    const updated = await prisma.studentCalendarEvent.update({
      where: { id: ev.id },
      data: { completed: !ev.completed },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}
