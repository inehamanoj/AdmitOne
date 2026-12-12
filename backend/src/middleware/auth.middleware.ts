import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/app.error';
import { Role } from '../generated/prisma/client';

const BEARER_PREFIX = 'Bearer ';

export interface AuthenticatedUser {
  id: string;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

function isValidRole(value: unknown): value is Role {
  return value === Role.USER || value === Role.ADMIN;
}

function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader || !authorizationHeader.startsWith(BEARER_PREFIX)) {
    return null;
  }

  const token = authorizationHeader.slice(BEARER_PREFIX.length).trim();
  return token.length > 0 ? token : null;
}

function parseTokenPayload(decoded: string | jwt.JwtPayload): AuthenticatedUser | null {
  if (typeof decoded !== 'object' || decoded === null) {
    return null;
  }

  const id: unknown = decoded['id'];
  const role: unknown = decoded['role'];

  if (typeof id !== 'string' || id.length === 0 || !isValidRole(role)) {
    return null;
  }

  return { id, role };
}

/**
 * Verifies the Bearer JWT from the Authorization header and attaches `{ id, role }` to `req.user`.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next(new UnauthorizedError('Missing or invalid authorization token'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = parseTokenPayload(decoded);

    if (!user) {
      next(new UnauthorizedError('Invalid authentication token payload'));
      return;
    }

    req.user = user;
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}
