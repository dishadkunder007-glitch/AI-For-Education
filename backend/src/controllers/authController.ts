import { NextFunction, Request, Response } from 'express';
import {
  authenticateWithGoogle,
  getStudentBundleById,
  loginStudentAccount,
  registerStudentAccount,
} from '../services/authService.js';
import { env } from '../config/env.js';
import { RequestWithStudent } from '../middleware/authMiddleware.js';

export async function registerController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await registerStudentAccount(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await loginStudentAccount(req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function googleAuthController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authenticateWithGoogle(req.body);
    const statusCode = !result.requiresOnboarding && result.isNewAccount ? 201 : 200;
    res.status(statusCode).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export function googleConfigController(_req: Request, res: Response) {
  res.json({
    success: true,
    data: {
      configured: Boolean(env.googleClientId),
    },
  });
}

export async function logoutController(_req: Request, res: Response) {
  // Stateless JWT sign-out acknowledgement; client discards token cleanly
  res.json({ success: true, data: { message: 'Logged out successfully' } });
}

export async function meController(req: RequestWithStudent, res: Response, next: NextFunction) {
  try {
    const bundle = await getStudentBundleById(req.student!.id);
    res.json({ success: true, data: bundle });
  } catch (err) {
    next(err);
  }
}
