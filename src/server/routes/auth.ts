import { and, eq, lt } from 'drizzle-orm';
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { sessions, users } from '../db/schema';
import {
  createPkceChallenge,
  generateRandomToken,
  sha256Hex,
  signPayload,
  timingSafeEqualStrings,
  verifySignedPayload,
} from '../lib/crypto';
import { isHttpsOrigin, resolveAppOrigin } from '../lib/origin';
import {
  resolveSessionFromCookie,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from '../middleware/auth';
import type { AppEnv } from '../types';

const OAUTH_STATE_COOKIE = 'ht_oauth_state';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 Minuten

interface OAuthStatePayload {
  state: string;
  codeVerifier: string;
  exp: number;
}

const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().optional(),
});

const googleUserInfoSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  email_verified: z.boolean().optional(),
  name: z.string().min(1).optional(),
  picture: z.string().url().optional(),
});

export const authRoutes = new Hono<AppEnv>()
  .get('/google', async (c) => {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET } = c.env;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !SESSION_SECRET) {
      return c.json(
        {
          error:
            'Google OAuth ist noch nicht vollständig konfiguriert. Bitte prüfe die Server-Umgebungsvariablen.',
        },
        500,
      );
    }

    const state = generateRandomToken(24);
    const codeVerifier = generateRandomToken(32);
    const codeChallenge = await createPkceChallenge(codeVerifier);

    const signedState = await signPayload<OAuthStatePayload>(
      {
        state,
        codeVerifier,
        exp: Date.now() + OAUTH_STATE_TTL_MS,
      },
      SESSION_SECRET,
    );

    const secure = isHttpsOrigin(c.req.raw, c.env);
    setCookie(c, OAUTH_STATE_COOKIE, signedState, {
      httpOnly: true,
      sameSite: 'Lax',
      secure,
      path: '/api/auth',
      maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000),
    });

    const appOrigin = resolveAppOrigin(c.req.raw, c.env);
    const redirectUri = `${appOrigin}/api/auth/google/callback`;

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('prompt', 'select_account');

    return c.redirect(authUrl.toString(), 302);
  })
  .get('/google/callback', async (c) => {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SESSION_SECRET } = c.env;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !SESSION_SECRET) {
      return c.redirect('/login?error=server_config', 302);
    }

    const oauthError = c.req.query('error');
    if (oauthError) {
      deleteCookie(c, OAUTH_STATE_COOKIE, { path: '/api/auth' });
      return c.redirect('/login?error=oauth_cancelled', 302);
    }

    const code = c.req.query('code');
    const state = c.req.query('state');
    const rawStateCookie = getCookie(c, OAUTH_STATE_COOKIE);

    deleteCookie(c, OAUTH_STATE_COOKIE, { path: '/api/auth' });

    if (!code || !state || !rawStateCookie) {
      return c.redirect('/login?error=oauth_state', 302);
    }

    const statePayload = await verifySignedPayload<OAuthStatePayload>(rawStateCookie, SESSION_SECRET);
    if (
      !statePayload ||
      statePayload.exp < Date.now() ||
      !timingSafeEqualStrings(statePayload.state, state)
    ) {
      return c.redirect('/login?error=oauth_state', 302);
    }

    const appOrigin = resolveAppOrigin(c.req.raw, c.env);
    const redirectUri = `${appOrigin}/api/auth/google/callback`;

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: statePayload.codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      let errorSummary = `status=${tokenResponse.status}`;
      try {
        const errBody = (await tokenResponse.json()) as {
          error?: string;
          error_description?: string;
        };
        if (errBody.error) {
          errorSummary += ` error=${errBody.error}`;
        }
        if (errBody.error_description) {
          errorSummary += ` description=${errBody.error_description}`;
        }
      } catch {
        // Ignore non-JSON error body
      }
      console.error(`Google OAuth token exchange failed (${errorSummary})`);
      return c.redirect('/login?error=oauth_exchange', 302);
    }

    const parsedToken = googleTokenResponseSchema.safeParse(await tokenResponse.json());
    if (!parsedToken.success) {
      return c.redirect('/login?error=oauth_exchange', 302);
    }

    const userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: {
        Authorization: `Bearer ${parsedToken.data.access_token}`,
      },
    });

    if (!userInfoResponse.ok) {
      console.error('Google userinfo request failed:', userInfoResponse.status);
      return c.redirect('/login?error=oauth_profile', 302);
    }

    const parsedUser = googleUserInfoSchema.safeParse(await userInfoResponse.json());
    if (!parsedUser.success || parsedUser.data.email_verified === false) {
      return c.redirect('/login?error=oauth_profile', 302);
    }

    const profile = parsedUser.data;
    const now = Date.now();
    const displayName = profile.name?.trim() || profile.email.split('@')[0] || 'Nutzer';

    const existingUsers = await c.var.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.googleSub, profile.sub))
      .limit(1);

    let userId: string;
    const existing = existingUsers[0];
    if (existing) {
      userId = existing.id;
      await c.var.db
        .update(users)
        .set({
          email: profile.email,
          name: displayName,
          avatarUrl: profile.picture ?? null,
          updatedAt: now,
        })
        .where(eq(users.id, userId));
    } else {
      userId = crypto.randomUUID();
      await c.var.db.insert(users).values({
        id: userId,
        googleSub: profile.sub,
        email: profile.email,
        name: displayName,
        avatarUrl: profile.picture ?? null,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Bereinige abgelaufene Sessions dieses Nutzers nebenläufig
    await c.var.db
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, now)));

    const rawSessionToken = generateRandomToken(32);
    const sessionId = await sha256Hex(rawSessionToken);
    await c.var.db.insert(sessions).values({
      id: sessionId,
      userId,
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    const secure = isHttpsOrigin(c.req.raw, c.env);
    setCookie(c, SESSION_COOKIE_NAME, rawSessionToken, {
      httpOnly: true,
      sameSite: 'Lax',
      secure,
      path: '/',
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });

    return c.redirect('/', 302);
  })
  .post('/logout', async (c) => {
    const rawToken = getCookie(c, SESSION_COOKIE_NAME);
    if (rawToken) {
      const sessionId = await sha256Hex(rawToken);
      await c.var.db.delete(sessions).where(eq(sessions.id, sessionId));
    }

    const secure = isHttpsOrigin(c.req.raw, c.env);
    deleteCookie(c, SESSION_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      secure,
    });

    return c.json({ ok: true }, 200);
  })
  .get('/me', async (c) => {
    const resolved = await resolveSessionFromCookie(c);
    if (!resolved) {
      return c.json({ error: 'Nicht angemeldet.' }, 401);
    }
    return c.json({ user: resolved.user }, 200);
  });
