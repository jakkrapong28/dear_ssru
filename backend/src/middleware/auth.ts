import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export type SessionClaims = { email: string; role: 'member' | 'admin' };
export type AuthenticatedRequest = Request & { session?: SessionClaims };

const sessionCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export const issueSession = (res: Response, claims: SessionClaims) => {
  const token = jwt.sign(claims, config.jwtSecret, { expiresIn: '7d' });
  res.cookie('dear_ssru_session', token, {
    ...sessionCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const clearSession = (res: Response) => {
  res.clearCookie('dear_ssru_session', sessionCookieOptions());
};

export const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.cookies?.dear_ssru_session;
  if (!token) return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
  try {
    req.session = jwt.verify(token, config.jwtSecret) as SessionClaims;
    next();
  } catch {
    return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง' });
  }
};

export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (req.session?.email.toLowerCase() !== config.ownerEmail || req.session.role !== 'admin') {
    return res.status(403).json({ error: 'สำหรับเจ้าของเว็บเท่านั้น' });
  }
  next();
};
