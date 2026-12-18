import { hc } from 'hono/client';
import { OFFLINE_MUTATION_ERROR_MESSAGE } from '@shared/pwa';
import type { AppType } from '@server/index';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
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

export async function parseApiResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    return (await res.json()) as T;
  }

  let message = 'Die Anfrage konnte nicht verarbeitet werden. Bitte versuche es erneut.';
  try {
    const body = (await res.json()) as { error?: string };
    if (typeof body.error === 'string' && body.error.trim().length > 0) {
      message = body.error;
    }
  } catch {
    if (res.status === 401) {
      message = 'Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.';
    } else if (res.status >= 500) {
      message = 'Der Server ist gerade nicht erreichbar. Bitte versuche es gleich erneut.';
    }
  }

  throw new ApiError(message, res.status);
}
