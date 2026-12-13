import type { ApiErrorBody } from '../types/api';

const API_BASE_URL = '/api';
const TOKEN_STORAGE_KEY = 'admitone_jwt';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false;
  }
  const errObj = (value as { error: unknown }).error;
  if (typeof errObj !== 'object' || errObj === null) {
    return false;
  }
  return (
    'code' in errObj &&
    typeof (errObj as { code: unknown }).code === 'string' &&
    'message' in errObj &&
    typeof (errObj as { message: unknown }).message === 'string'
  );
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, skipAuth = false, signal } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the server. Please check your connection.');
  }

  const rawText = await response.text();
  let parsedBody: unknown = null;
  if (rawText.trim().length > 0) {
    try {
      parsedBody = JSON.parse(rawText) as unknown;
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    const errorCode = isApiErrorBody(parsedBody) ? parsedBody.error.code : 'REQUEST_FAILED';
    const errorMessage = isApiErrorBody(parsedBody)
      ? parsedBody.error.message
      : `Request failed with status ${response.status}`;

    if (response.status === 401 && !skipAuth) {
      clearStoredToken();
      unauthorizedHandler?.();
    }

    throw new ApiError(response.status, errorCode, errorMessage);
  }

  return parsedBody as T;
}
