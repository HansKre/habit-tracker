import type { D1Database } from '@cloudflare/workers-types';
import type { UserDto } from '@shared/schemas';
import type { AppDatabase } from './db';

export type EnvBindings = {
  DB: D1Database;
  ASSETS?: { fetch: (input: Request) => Promise<Response> };
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  APP_URL?: string;
};

export type AppVariables = {
  db: AppDatabase;
  user: UserDto | null;
  sessionId: string | null;
};

export type AppEnv = {
  Bindings: EnvBindings;
  Variables: AppVariables;
};

/** Env after `requireAuth`: user and session are guaranteed. */
export type AuthedEnv = {
  Bindings: EnvBindings;
  Variables: AppVariables & {
    user: UserDto;
    sessionId: string;
  };
};
