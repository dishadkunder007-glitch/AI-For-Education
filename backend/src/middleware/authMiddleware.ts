import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { prisma } from '../database/prismaClient.js';

export interface RequestWithStudent extends Request {
  student?: {
    id: string;
    email: string;
    role: 'student';
  };
}

export async function requireAuth(
  req: RequestWithStudent,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing Bearer authentication token');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Empty Bearer token');
    }

    const decoded = verifyAccessToken(token);
    const student = await prisma.student.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!student || !student.isActive) {
      throw new UnauthorizedError('Student account is invalid or inactive');
    }
    if (student.role !== 'student') {
      throw new ForbiddenError('Student role required');
    }

    req.student = {
      id: student.id,
      email: student.email,
      role: 'student',
    };
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError || err instanceof ForbiddenError) {
      return next(err);
    }
    return next(new UnauthorizedError('Invalid or expired session token'));
  }
}

export function requireRole(allowedRoles: ('student')[]) {
  return (req: RequestWithStudent, _res: Response, next: NextFunction) => {
    if (!req.student) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.student.role)) {
      return next(new ForbiddenError('Insufficient role privileges'));
    }
    next();
  };
}
