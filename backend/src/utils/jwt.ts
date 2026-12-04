import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthJwtPayload {
  sub: string;
  email: string;
  role: 'student';
  iat?: number;
  exp?: number;
}

export function signAccessToken(payload: Omit<AuthJwtPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AuthJwtPayload {
  return jwt.verify(token, env.jwtSecret) as AuthJwtPayload;
}
