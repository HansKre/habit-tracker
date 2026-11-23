import type { AppDatabase } from './db';
import type { UserDto } from '@shared/schemas';

export interface EnvBindings {
  DB: D1Database;
  ASSETS?: Fetcher;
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
