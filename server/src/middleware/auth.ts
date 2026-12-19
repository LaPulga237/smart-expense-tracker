import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { store } from '../repositories/store';
import type { UserRecord } from '../models/types';
import { forbidden, unauthorized } from '../utils/errors';

export interface AuthRequest extends Request {
  user?: UserRecord;
}

interface TokenPayload {
  sub: string;
  email: string;
}

export function signAuthToken(user: Pick<UserRecord, 'id' | 'email'>): string {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function setAuthCookie(res: Response, token: string): void {
  const maxAgeSeconds = 7 * 24 * 60 * 60;
  // Emit HttpOnly; Secure; SameSite=None; Partitioned for cross-site AI Studio iframe compatibility.
  res.setHeader(
    'Set-Cookie',
    `${env.COOKIE_NAME}=${encodeURIComponent(
      token
    )}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSeconds}`
  );
}

export function clearAuthCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${env.COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`
  );
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  // Only enforce on cookie-authenticated requests (Bearer-only API callers skip CSRF)
  const hasCookie = Boolean(req.cookies?.[env.COOKIE_NAME]);
  if (!hasCookie) {
    return next();
  }

  const customHeader = req.get('X-Requested-With');
  if (customHeader === 'FinTrack-Client') {
    return next();
  }

  const origin = req.get('Origin');
  const expectedHost = req.get('X-Forwarded-Host') || req.get('Host');
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === expectedHost.split(',')[0].trim()) {
        return next();
      }
    } catch {
      return next(forbidden('Invalid request origin'));
    }
  }

  return next(forbidden('Cross-site request blocked'));
}

export async function requireAuth(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    let token: string | undefined;

    const authHeader = req.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.cookies?.[env.COOKIE_NAME]) {
      token = String(req.cookies[env.COOKIE_NAME]);
    }

    if (!token) {
      return next(unauthorized('Please sign in to continue'));
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    if (!decoded?.sub) {
      return next(unauthorized('Invalid session token'));
    }

    const user = await store.findUserById(decoded.sub);
    if (!user) {
      return next(unauthorized('Account no longer exists'));
    }

    req.user = user;
    return next();
  } catch {
    return next(unauthorized('Your session has expired. Please sign in again.'));
  }
}
