import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from './db.ts';

export const AUTH_COOKIE_NAME = 'sky_studio_token';

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'sky-design-studio-jwt-secret-2026';
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string | null;
  city: string | null;
  email_verified: number;
  provider: string;
  created_at: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function sanitizeText(input: string, maxLen = 2000): string {
  return input
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signAuthToken(user: { id: number; email: string; role: string }): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, getJwtSecret(), {
    expiresIn: '7d',
  });
}

export function verifyAuthToken(token: string): { sub: number; email: string; role: string } | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      email: string;
      role: string;
    };
    return decoded;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
}

export function loadUserFromRequest(req: Request): AuthUser | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const token = cookieToken || bearerToken;
  if (!token) return null;

  const decoded = verifyAuthToken(token);
  if (!decoded) return null;

  const db = getDb();
  const user = db
    .prepare(
      'SELECT id, name, email, role, phone, city, email_verified, provider, created_at FROM users WHERE id = ?'
    )
    .get(decoded.sub) as AuthUser | undefined;

  return user ?? null;
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  req.user = loadUserFromRequest(req) ?? undefined;
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = loadUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = loadUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  req.user = user;
  next();
}

export function generateRandomToken(): string {
  return crypto.randomBytes(24).toString('hex');
}
