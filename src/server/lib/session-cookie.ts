import type { Context } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import type { CookieOptions } from 'hono/utils/cookie';
import type { AppEnv, AuthedEnv } from '../types';

type AnyContext = Context<AppEnv> | Context<AuthedEnv>;
import { isHttpsOrigin } from './origin';

export const SESSION_COOKIE_BASE_NAME = 'ht_session';
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 Tage

/** `__Host-` binds the cookie to the exact host (Secure, Path=/, no Domain). */
export function sessionCookieName(secure: boolean): string {
  return secure ? `__Host-${SESSION_COOKIE_BASE_NAME}` : SESSION_COOKIE_BASE_NAME;
}

export function isSecureContext(c: AnyContext): boolean {
  return isHttpsOrigin(c.req.raw, c.env);
}

function baseCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, sameSite: 'Lax', secure, path: '/' };
}

export function getSessionCookieName(c: AnyContext): string {
  return sessionCookieName(isSecureContext(c));
}

export function setSessionCookie(c: AnyContext, rawToken: string): void {
  const secure = isSecureContext(c);
  setCookie(c, sessionCookieName(secure), rawToken, {
    ...baseCookieOptions(secure),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(c: AnyContext): void {
  const secure = isSecureContext(c);
  deleteCookie(c, sessionCookieName(secure), baseCookieOptions(secure));
}
