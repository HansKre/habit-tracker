import type { D1Database } from '@cloudflare/workers-types';
import type { UserDto } from '@shared/schemas';
import type { AppDatabase } from './db';

export interface EnvBindings {
  DB: D1Database;
  ASSETS?: { fetch: (input: Request) => Promise<Response> };
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  APP_URL?: string;
}

export interface AppVariables {
  db: AppDatabase;
  user: UserDto | null;
  sessionId: string | null;
}

export interface AppEnv {
  Bindings: EnvBindings;
  Variables: AppVariables;
}
