import type { AuthUser, Role } from '../types/api';

function isRole(value: unknown): value is Role {
  return value === 'USER' || value === 'ADMIN';
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (base64.length % 4)) % 4;
  const padded = `${base64}${'='.repeat(paddingLength)}`;
  return atob(padded);
}

/**
 * Decodes and validates the JWT payload claims needed by the UI.
 * Returns null if the token is malformed or already expired.
 */
export function decodeJwtUser(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const payloadSegment = parts[1];
    if (!payloadSegment) {
      return null;
    }

    const json = decodeBase64Url(payloadSegment);
    const parsed: unknown = JSON.parse(json);

    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    const id = record['id'];
    const role = record['role'];
    const exp = record['exp'];

    if (typeof id !== 'string' || !isRole(role) || typeof exp !== 'number') {
      return null;
    }

    if (exp * 1000 <= Date.now()) {
      return null;
    }

    return { id, role, exp };
  } catch {
    return null;
  }
}
