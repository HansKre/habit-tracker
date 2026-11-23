import type { EnvBindings } from '../types';

export function resolveAppOrigin(request: Request, env: EnvBindings): string {
  if (env.APP_URL) {
    try {
      return new URL(env.APP_URL).origin;
    } catch {
      // Fall back to request URL if APP_URL is malformed
    }
  }
  return new URL(request.url).origin;
}

export function isHttpsOrigin(request: Request, env: EnvBindings): boolean {
  const origin = resolveAppOrigin(request, env);
  return origin.startsWith('https://');
}
