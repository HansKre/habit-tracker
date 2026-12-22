import { DetailedError, hc, parseResponse, type ClientResponse } from 'hono/client';
import {
  FROM_CACHE_HEADER,
  FROM_CACHE_HEADER_VALUE,
  OFFLINE_MUTATION_ERROR_MESSAGE,
} from '@shared/pwa';
import type { AppType } from '@server/index';
import { clearApiUrlStale, markApiUrlStale } from '@/state/pwa';

const DEFAULT_ERROR_MESSAGE =
  'Die Anfrage konnte nicht verarbeitet werden. Bitte versuche es erneut.';

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(message: string, status: number, data: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function assertOnlineForMutation(): void {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new ApiError(OFFLINE_MUTATION_ERROR_MESSAGE, 0);
  }
}

export const apiClient = hc<AppType>('/', {
  headers: {
    'X-Requested-With': 'fetch',
  },
  init: {
    credentials: 'same-origin',
  },
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getErrorMessage(data: unknown, status: number): string {
  if (isRecord(data) && typeof data.error === 'string' && data.error.trim().length > 0) {
    return data.error;
  }
  if (status === 401) {
    return 'Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.';
  }
  if (status >= 500) {
    return 'Der Server ist gerade nicht erreichbar. Bitte versuche es gleich erneut.';
  }
  return DEFAULT_ERROR_MESSAGE;
}

function toApiError(err: DetailedError): ApiError {
  const status = typeof err.statusCode === 'number' ? err.statusCode : 0;
  const detail: unknown = err.detail;
  const data = isRecord(detail) ? detail.data : null;
  return new ApiError(getErrorMessage(data, status), status, data);
}

function trackApiCacheStatus(response: Response): void {
  if (!response.url) {
    return;
  }
  if (response.headers.get(FROM_CACHE_HEADER) === FROM_CACHE_HEADER_VALUE) {
    markApiUrlStale(response.url);
  } else {
    clearApiUrlStale(response.url);
  }
}

/** Typed success body (inferred from the Hono route); non-2xx responses throw ApiError. */
export async function readApi<T extends ClientResponse<unknown>>(res: T | Promise<T>) {
  try {
    const data = await parseResponse(res);
    const response = await res;
    trackApiCacheStatus(response);
    return data;
  } catch (err) {
    if (err instanceof DetailedError) {
      throw toApiError(err);
    }
    throw err;
  }
}

export function getApiErrorCode(err: unknown): string | null {
  if (err instanceof ApiError && isRecord(err.data) && typeof err.data.code === 'string') {
    return err.data.code;
  }
  return null;
}
