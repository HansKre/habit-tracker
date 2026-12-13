import fs from 'node:fs';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { hc } from 'hono/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy, type PlatformProxy } from 'wrangler';
import { createDb } from '@server/db';
import { habits, sessions, users } from '@server/db/schema';
import { createApp, type AppType } from '@server/index';
import { generateRandomToken, sha256Hex } from '@server/lib/crypto';
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from '@server/middleware/auth';
import type { EnvBindings } from '@server/types';

const TEST_ORIGIN = 'http://localhost:5173';

describe('API integration, auth, CSRF, and user isolation', () => {
  let proxy: PlatformProxy<EnvBindings>;
  let env: EnvBindings;
  const { app } = createApp();

  let userACookie = '';
  let userBCookie = '';

  async function seedUserSession(googleSub: string, email: string, name: string): Promise<string> {
    const db = createDb(env.DB);
    const now = Date.now();
    const userId = crypto.randomUUID();
    await db.insert(users).values({
      id: userId,
      googleSub,
      email,
      name,
      avatarUrl: null,
      createdAt: now,
      updatedAt: now,
    });

    const rawToken = generateRandomToken(32);
    const sessionId = await sha256Hex(rawToken);
    await db.insert(sessions).values({
      id: sessionId,
      userId,
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    return `${SESSION_COOKIE_NAME}=${rawToken}`;
  }

  beforeAll(async () => {
    proxy = await getPlatformProxy<EnvBindings>({
      configPath: 'wrangler.jsonc',
      persist: false,
      remoteBindings: false,
    });

    env = {
      ...proxy.env,
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      SESSION_SECRET: 'test-session-secret-at-least-32-chars-long',
      APP_URL: TEST_ORIGIN,
    };

    const drizzleDir = path.resolve(process.cwd(), 'drizzle');
    const migrationFiles = fs
      .readdirSync(drizzleDir)
      .filter((name) => name.endsWith('.sql'))
      .sort();

    for (const fileName of migrationFiles) {
      const sql = fs.readFileSync(path.join(drizzleDir, fileName), 'utf8');
      const statements = sql
        .split('--> statement-breakpoint')
        .map((s) => s.trim())
        .filter(Boolean);

      for (const stmt of statements) {
        await env.DB.prepare(stmt).run();
      }
    }

    userACookie = await seedUserSession('sub-user-a', 'alice@example.com', 'Alice');
    userBCookie = await seedUserSession('sub-user-b', 'bob@example.com', 'Bob');
  });

  afterAll(async () => {
    await proxy.dispose();
  });

  it('returns 401 for unauthenticated requests to protected endpoints', async () => {
    const meRes = await app.request('/api/auth/me', {}, env);
    expect(meRes.status).toBe(401);

    const habitsRes = await app.request('/api/habits/today', {}, env);
    expect(habitsRes.status).toBe(401);
  });

  it('starts Google OAuth flow with PKCE and HttpOnly state cookie', async () => {
    const res = await app.request('/api/auth/google', {}, env);
    expect(res.status).toBe(302);
    const location = res.headers.get('Location') ?? '';
    expect(location.startsWith('https://accounts.google.com/o/oauth2/v2/auth')).toBe(true);
    expect(location).toContain('code_challenge_method=S256');
    expect(location).toContain(
      `redirect_uri=${encodeURIComponent(`${TEST_ORIGIN}/api/auth/google/callback`)}`,
    );
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('ht_oauth_state=');
    expect(setCookie).toContain('HttpOnly');
  });

  it('blocks state-changing requests missing Origin or CSRF header', async () => {
    const res = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: {
          Cookie: userACookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: 'Lesen' }),
      },
      env,
    );
    expect(res.status).toBe(403);
  });

  it('creates habits, upserts daily entries, enforces user isolation, and archives/restores', async () => {
    const csrfHeaders = {
      Origin: TEST_ORIGIN,
      'X-Requested-With': 'fetch',
      'Content-Type': 'application/json',
    };

    // Create habit as User A
    const createRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: userACookie },
        body: JSON.stringify({
          name: '20 Min Lesen',
          description: 'Sachbuch',
          icon: 'book-open',
          color: 'indigo',
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { habit: { id: string; name: string } };
    const habitId = created.habit.id;

    // Upsert entry for 2026-11-23 as success, then overwrite as missed
    const entry1Res = await app.request(
      `/api/habits/${habitId}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: userACookie },
        body: JSON.stringify({ date: '2026-11-23', status: 'success' }),
      },
      env,
    );
    expect(entry1Res.status).toBe(200);

    const entry2Res = await app.request(
      `/api/habits/${habitId}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: userACookie },
        body: JSON.stringify({ date: '2026-11-23', status: 'missed' }),
      },
      env,
    );
    expect(entry2Res.status).toBe(200);
    const entry2Body = (await entry2Res.json()) as { entry: { status: string } };
    expect(entry2Body.entry.status).toBe('missed');

    // Verify today endpoint returns updated status and only 1 entry
    const todayRes = await app.request(
      '/api/habits/today?date=2026-11-23',
      { headers: { Cookie: userACookie } },
      env,
    );
    expect(todayRes.status).toBe(200);
    const todayBody = (await todayRes.json()) as {
      habits: Array<{ id: string; todayEntry: { status: string } | null }>;
    };
    expect(todayBody.habits).toHaveLength(1);
    expect(todayBody.habits[0]?.todayEntry?.status).toBe('missed');

    // User B must NOT be able to read, patch, delete, or mutate User A's habit
    const bTodayRes = await app.request(
      '/api/habits/today?date=2026-11-23',
      { headers: { Cookie: userBCookie } },
      env,
    );
    const bTodayBody = (await bTodayRes.json()) as { habits: unknown[] };
    expect(bTodayBody.habits).toHaveLength(0);

    const bPatchRes = await app.request(
      `/api/habits/${habitId}`,
      {
        method: 'PATCH',
        headers: { ...csrfHeaders, Cookie: userBCookie },
        body: JSON.stringify({ name: 'Hijacked' }),
      },
      env,
    );
    expect(bPatchRes.status).toBe(404);

    const bEntriesRes = await app.request(
      `/api/habits/${habitId}/entries`,
      { headers: { Cookie: userBCookie } },
      env,
    );
    expect(bEntriesRes.status).toBe(404);

    // Archive and restore as User A
    const archiveRes = await app.request(
      `/api/habits/${habitId}`,
      {
        method: 'DELETE',
        headers: { ...csrfHeaders, Cookie: userACookie },
      },
      env,
    );
    expect(archiveRes.status).toBe(200);

    const archivedListRes = await app.request(
      '/api/habits?archived=true',
      { headers: { Cookie: userACookie } },
      env,
    );
    const archivedList = (await archivedListRes.json()) as { habits: Array<{ id: string }> };
    expect(archivedList.habits.some((h) => h.id === habitId)).toBe(true);

    const restoreRes = await app.request(
      `/api/habits/${habitId}`,
      {
        method: 'PATCH',
        headers: { ...csrfHeaders, Cookie: userACookie },
        body: JSON.stringify({ archived: false }),
      },
      env,
    );
    expect(restoreRes.status).toBe(200);

    // Logout invalidates session
    const logoutRes = await app.request(
      '/api/auth/logout',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: userACookie },
      },
      env,
    );
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await app.request('/api/auth/me', { headers: { Cookie: userACookie } }, env);
    expect(meAfterLogout.status).toBe(401);
  });

  it('preserves Content-Type: application/json alongside X-Requested-With in Hono hc RPC client', async () => {
    const rpcCookie = await seedUserSession('sub-user-rpc', 'rpc@example.com', 'RPC User');

    const rpcClient = hc<AppType>(TEST_ORIGIN, {
      headers: {
        'X-Requested-With': 'fetch',
        Origin: TEST_ORIGIN,
        Cookie: rpcCookie,
      },
      init: {
        credentials: 'same-origin',
      },
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const req = input instanceof Request ? input : new Request(input, init);
        expect(req.headers.get('X-Requested-With')).toBe('fetch');
        if (req.method === 'POST' || req.method === 'PATCH') {
          expect(req.headers.get('Content-Type')).toBe('application/json');
        }
        return app.request(req, {}, env);
      },
    });

    const createRes = await rpcClient.api.habits.$post({
      json: {
        name: 'Meditation',
        description: '10 Minuten morgens',
        icon: 'brain',
        color: 'violet',
      },
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { habit: { id: string; name: string } };
    expect(created.habit.name).toBe('Meditation');

    const patchRes = await rpcClient.api.habits[':id'].$patch({
      param: { id: created.habit.id },
      json: { name: 'Meditation täglich' },
    });
    expect(patchRes.status).toBe(200);

    const entryRes = await rpcClient.api.habits[':id'].entries.$post({
      param: { id: created.habit.id },
      json: { date: '2026-11-23', status: 'success', note: null },
    });
    expect(entryRes.status).toBe(200);
  });

  it('preserves comments on status-only updates, supports deleting entries, and serves tracked-dates & calendar with user isolation', async () => {
    const csrfHeaders = {
      Origin: TEST_ORIGIN,
      'X-Requested-With': 'fetch',
      'Content-Type': 'application/json',
    };

    const cookieA = await seedUserSession('sub-cal-a', 'cal-a@example.com', 'Cal Alice');
    const cookieB = await seedUserSession('sub-cal-b', 'cal-b@example.com', 'Cal Bob');

    const createHabitRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({ name: 'Joggen', icon: 'flame', color: 'orange' }),
      },
      env,
    );
    expect(createHabitRes.status).toBe(201);
    const { habit } = (await createHabitRes.json()) as { habit: { id: string } };

    // Save entry with comment
    const noteRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({
          date: '2026-01-15',
          status: 'success',
          note: '5 km im Park',
        }),
      },
      env,
    );
    expect(noteRes.status).toBe(200);
    const noteBody = (await noteRes.json()) as { entry: { note: string | null } };
    expect(noteBody.entry.note).toBe('5 km im Park');

    // Update status without sending note -> preserves existing note
    const statusOnlyRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({
          date: '2026-01-15',
          status: 'missed',
        }),
      },
      env,
    );
    expect(statusOnlyRes.status).toBe(200);
    const statusOnlyBody = (await statusOnlyRes.json()) as {
      entry: { status: string; note: string | null };
    };
    expect(statusOnlyBody.entry.status).toBe('missed');
    expect(statusOnlyBody.entry.note).toBe('5 km im Park');

    // Save another date, then clear note explicitly on 2026-01-15
    await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({
          date: '2026-02-01',
          status: 'success',
          note: 'Super Tempo',
        }),
      },
      env,
    );

    const clearNoteRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({
          date: '2026-01-15',
          status: 'success',
          note: '',
        }),
      },
      env,
    );
    expect(clearNoteRes.status).toBe(200);
    const clearNoteBody = (await clearNoteRes.json()) as { entry: { note: string | null } };
    expect(clearNoteBody.entry.note).toBeNull();

    // Check tracked-dates for User A and isolation for User B
    const trackedARes = await app.request(
      '/api/habits/tracked-dates?from=2026-01-01&to=2026-12-31',
      { headers: { Cookie: cookieA } },
      env,
    );
    expect(trackedARes.status).toBe(200);
    const trackedA = (await trackedARes.json()) as {
      countsByDate: Record<string, { total: number; success: number; missed: number }>;
    };
    expect(trackedA.countsByDate['2026-01-15']).toEqual({
      total: 1,
      success: 1,
      missed: 0,
      superFail: 0,
    });
    expect(trackedA.countsByDate['2026-02-01']).toEqual({
      total: 1,
      success: 1,
      missed: 0,
      superFail: 0,
    });

    const trackedBRes = await app.request(
      '/api/habits/tracked-dates?from=2026-01-01&to=2026-12-31',
      { headers: { Cookie: cookieB } },
      env,
    );
    const trackedB = (await trackedBRes.json()) as {
      countsByDate: Record<string, unknown>;
    };
    expect(Object.keys(trackedB.countsByDate)).toHaveLength(0);

    // Check calendar endpoint for User A and isolation for User B
    const calARes = await app.request(
      '/api/habits/calendar?year=2026',
      { headers: { Cookie: cookieA } },
      env,
    );
    expect(calARes.status).toBe(200);
    const calA = (await calARes.json()) as {
      year: number;
      habits: Array<{ id: string }>;
      entriesByDate: Record<string, Array<{ habitId: string; status: string; note: string | null }>>;
    };
    expect(calA.year).toBe(2026);
    expect(calA.habits).toHaveLength(1);
    expect(calA.entriesByDate['2026-02-01']).toEqual([
      { habitId: habit.id, status: 'success', count: null, note: 'Super Tempo' },
    ]);

    const calBRes = await app.request(
      '/api/habits/calendar?year=2026',
      { headers: { Cookie: cookieB } },
      env,
    );
    const calB = (await calBRes.json()) as {
      habits: unknown[];
      entriesByDate: Record<string, unknown>;
    };
    expect(calB.habits).toHaveLength(0);
    expect(Object.keys(calB.entriesByDate)).toHaveLength(0);

    // User B cannot delete User A's entry
    const deleteBRes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-01-15`,
      {
        method: 'DELETE',
        headers: { ...csrfHeaders, Cookie: cookieB },
      },
      env,
    );
    expect(deleteBRes.status).toBe(404);

    // User A deletes 2026-01-15 entry
    const deleteARes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-01-15`,
      {
        method: 'DELETE',
        headers: { ...csrfHeaders, Cookie: cookieA },
      },
      env,
    );
    expect(deleteARes.status).toBe(200);

    const trackedAfterDeleteRes = await app.request(
      '/api/habits/tracked-dates?from=2026-01-01&to=2026-12-31',
      { headers: { Cookie: cookieA } },
      env,
    );
    const trackedAfterDelete = (await trackedAfterDeleteRes.json()) as {
      countsByDate: Record<string, unknown>;
    };
    expect(trackedAfterDelete.countsByDate['2026-01-15']).toBeUndefined();
    expect(trackedAfterDelete.countsByDate['2026-02-01']).toBeDefined();
  });

  it('supports super_fail entries and paginated descending /api/habits/days with user isolation', async () => {
    const csrfHeaders = {
      Origin: TEST_ORIGIN,
      'X-Requested-With': 'fetch',
      'Content-Type': 'application/json',
    };

    const cookieA = await seedUserSession('sub-days-a', 'days-a@example.com', 'Days Alice');
    const cookieB = await seedUserSession('sub-days-b', 'days-b@example.com', 'Days Bob');

    const createHabitRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({ name: 'Kein Zucker', icon: 'leaf', color: 'emerald' }),
      },
      env,
    );
    expect(createHabitRes.status).toBe(201);
    const { habit } = (await createHabitRes.json()) as { habit: { id: string } };

    const superFailRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({
          date: '2026-01-03',
          status: 'super_fail',
          note: 'Eisbecher eskaliert',
        }),
      },
      env,
    );
    expect(superFailRes.status).toBe(200);
    const superFailBody = (await superFailRes.json()) as {
      entry: { status: string; note: string | null };
    };
    expect(superFailBody.entry.status).toBe('super_fail');
    expect(superFailBody.entry.note).toBe('Eisbecher eskaliert');

    await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookieA },
        body: JSON.stringify({
          date: '2026-01-01',
          status: 'success',
        }),
      },
      env,
    );

    const page1Res = await app.request(
      '/api/habits/days?cursor=2026-01-05&limit=3&minDate=2026-01-01',
      { headers: { Cookie: cookieA } },
      env,
    );
    expect(page1Res.status).toBe(200);
    const page1 = (await page1Res.json()) as {
      habits: Array<{ id: string }>;
      days: Array<{
        date: string;
        entries: Record<string, { status: string; note: string | null }>;
      }>;
      nextCursor: string | null;
    };

    expect(page1.habits).toHaveLength(1);
    expect(page1.days.map((d) => d.date)).toEqual(['2026-01-05', '2026-01-04', '2026-01-03']);
    expect(page1.days[0]?.entries).toEqual({});
    expect(page1.days[2]?.entries[habit.id]?.status).toBe('super_fail');
    expect(page1.days[2]?.entries[habit.id]?.note).toBe('Eisbecher eskaliert');
    expect(page1.nextCursor).toBe('2026-01-02');

    const page2Res = await app.request(
      `/api/habits/days?cursor=${page1.nextCursor}&limit=3&minDate=2026-01-01`,
      { headers: { Cookie: cookieA } },
      env,
    );
    expect(page2Res.status).toBe(200);
    const page2 = (await page2Res.json()) as typeof page1;
    expect(page2.days.map((d) => d.date)).toEqual(['2026-01-02', '2026-01-01']);
    expect(page2.days[1]?.entries[habit.id]?.status).toBe('success');
    expect(page2.nextCursor).toBeNull();

    const userBDaysRes = await app.request(
      '/api/habits/days?cursor=2026-01-05&limit=3&minDate=2026-01-01',
      { headers: { Cookie: cookieB } },
      env,
    );
    expect(userBDaysRes.status).toBe(200);
    const userBDays = (await userBDaysRes.json()) as typeof page1;
    expect(userBDays.habits).toHaveLength(0);
    expect(userBDays.days.every((d) => Object.keys(d.entries).length === 0)).toBe(true);
  });

  it('supports small_counter and large_counter habits, editing habitType, rejecting super_fail, and returning counts across endpoints', async () => {
    const csrfHeaders = {
      Origin: TEST_ORIGIN,
      'X-Requested-With': 'fetch',
      'Content-Type': 'application/json',
    };

    const cookie = await seedUserSession('sub-counter', 'counter@example.com', 'Counter User');

    // Create small_counter and large_counter habits
    const smallRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          name: 'Snacks',
          icon: 'flame',
          color: 'rose',
          habitType: 'small_counter',
        }),
      },
      env,
    );
    expect(smallRes.status).toBe(201);
    const smallCreated = (await smallRes.json()) as {
      habit: { id: string; habitType: string };
    };
    expect(smallCreated.habit.habitType).toBe('small_counter');

    const largeRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          name: 'Kalorien drüber',
          icon: 'heart',
          color: 'amber',
          habitType: 'large_counter',
        }),
      },
      env,
    );
    expect(largeRes.status).toBe(201);
    const largeCreated = (await largeRes.json()) as {
      habit: { id: string; habitType: string };
    };
    expect(largeCreated.habit.habitType).toBe('large_counter');

    // Reject super_fail on both counter habit types
    const smallSuperFail = await app.request(
      `/api/habits/${smallCreated.habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-04-01', status: 'super_fail' }),
      },
      env,
    );
    expect(smallSuperFail.status).toBe(400);

    const largeSuperFail = await app.request(
      `/api/habits/${largeCreated.habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-04-01', status: 'super_fail' }),
      },
      env,
    );
    expect(largeSuperFail.status).toBe(400);

    // Small counter: count 3 -> missed, count 0 -> success
    const smallFailRes = await app.request(
      `/api/habits/${smallCreated.habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-04-02', status: 'missed', count: 3 }),
      },
      env,
    );
    expect(smallFailRes.status).toBe(200);
    const smallFailBody = (await smallFailRes.json()) as {
      entry: { status: string; count: number | null };
    };
    expect(smallFailBody.entry.status).toBe('missed');
    expect(smallFailBody.entry.count).toBe(3);

    const smallZeroRes = await app.request(
      `/api/habits/${smallCreated.habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-04-01', status: 'success', count: 0 }),
      },
      env,
    );
    expect(smallZeroRes.status).toBe(200);
    const smallZeroBody = (await smallZeroRes.json()) as {
      entry: { status: string; count: number | null };
    };
    expect(smallZeroBody.entry.status).toBe('success');
    expect(smallZeroBody.entry.count).toBe(0);

    // Large counter: count 350 -> missed, count 0 -> success
    const largeFailRes = await app.request(
      `/api/habits/${largeCreated.habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-04-02', status: 'missed', count: 350 }),
      },
      env,
    );
    expect(largeFailRes.status).toBe(200);
    const largeFailBody = (await largeFailRes.json()) as {
      entry: { status: string; count: number | null };
    };
    expect(largeFailBody.entry.status).toBe('missed');
    expect(largeFailBody.entry.count).toBe(350);

    const largeZeroRes = await app.request(
      `/api/habits/${largeCreated.habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-04-01', status: 'success', count: 0 }),
      },
      env,
    );
    expect(largeZeroRes.status).toBe(200);

    // Verify counts returned on /days, /today, /calendar, and /:id/entries
    const daysRes = await app.request(
      '/api/habits/days?cursor=2026-04-02&limit=2&minDate=2026-04-01',
      { headers: { Cookie: cookie } },
      env,
    );
    expect(daysRes.status).toBe(200);
    const daysBody = (await daysRes.json()) as {
      habits: Array<{ id: string; habitType: string }>;
      days: Array<{
        date: string;
        entries: Record<string, { status: string; count: number | null }>;
      }>;
    };
    expect(daysBody.days[0]?.entries[smallCreated.habit.id]?.count).toBe(3);
    expect(daysBody.days[0]?.entries[largeCreated.habit.id]?.count).toBe(350);
    expect(daysBody.days[1]?.entries[smallCreated.habit.id]?.count).toBe(0);

    const todayRes = await app.request(
      '/api/habits/today?date=2026-04-02',
      { headers: { Cookie: cookie } },
      env,
    );
    expect(todayRes.status).toBe(200);
    const todayBody = (await todayRes.json()) as {
      habits: Array<{ id: string; todayEntry: { count: number | null } | null }>;
    };
    expect(todayBody.habits.find((h) => h.id === smallCreated.habit.id)?.todayEntry?.count).toBe(3);
    expect(todayBody.habits.find((h) => h.id === largeCreated.habit.id)?.todayEntry?.count).toBe(350);

    const calRes = await app.request(
      '/api/habits/calendar?year=2026',
      { headers: { Cookie: cookie } },
      env,
    );
    expect(calRes.status).toBe(200);
    const calBody = (await calRes.json()) as {
      habits: Array<{ id: string; habitType: string }>;
      entriesByDate: Record<string, Array<{ habitId: string; status: string; count: number | null }>>;
    };
    expect(calBody.habits.find((h) => h.id === largeCreated.habit.id)?.habitType).toBe(
      'large_counter',
    );
    expect(
      calBody.entriesByDate['2026-04-02']?.find((e) => e.habitId === largeCreated.habit.id)?.count,
    ).toBe(350);

    const entriesRes = await app.request(
      `/api/habits/${smallCreated.habit.id}/entries?date=2026-04-02&days=7`,
      { headers: { Cookie: cookie } },
      env,
    );
    expect(entriesRes.status).toBe(200);
    const entriesBody = (await entriesRes.json()) as {
      days: Array<{ date: string; count: number | null }>;
    };
    expect(entriesBody.days.find((d) => d.date === '2026-04-02')?.count).toBe(3);

    // Edit habitType via PATCH and delete counter entry
    const patchTypeRes = await app.request(
      `/api/habits/${smallCreated.habit.id}`,
      {
        method: 'PATCH',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ habitType: 'large_counter' }),
      },
      env,
    );
    expect(patchTypeRes.status).toBe(200);
    const patched = (await patchTypeRes.json()) as { habit: { habitType: string } };
    expect(patched.habit.habitType).toBe('large_counter');

    const delEntryRes = await app.request(
      `/api/habits/${smallCreated.habit.id}/entries?date=2026-04-02`,
      {
        method: 'DELETE',
        headers: { ...csrfHeaders, Cookie: cookie },
      },
      env,
    );
    expect(delEntryRes.status).toBe(200);
  });

  it('treats large_counter habits as implicitly fulfilled (0 = success) on /today and /:id/entries until overridden by > 0', async () => {
    const csrfHeaders = {
      Origin: TEST_ORIGIN,
      'X-Requested-With': 'fetch',
      'Content-Type': 'application/json',
    };

    const cookie = await seedUserSession(
      'sub-implicit-lc',
      'implicit-lc@example.com',
      'Implicit LC User',
    );

    const createRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          name: 'Zucker-Kalorien',
          icon: 'heart',
          color: 'emerald',
          habitType: 'large_counter',
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const { habit } = (await createRes.json()) as { habit: { id: string } };

    // Set createdAt to 2026-06-01T10:00:00Z; implicit success still applies from MIN_TRACKING_DATE (2026-01-01)
    const db = createDb(env.DB);
    const createdAtMs = Date.UTC(2026, 5, 1, 10, 0, 0);
    await db.update(habits).set({ createdAt: createdAtMs }).where(eq(habits.id, habit.id));

    // Even before createdAt, /today on 2026-01-04 should treat 2026-01-01..2026-01-04 as success (count 0) with streak 4
    const todayRes = await app.request(
      '/api/habits/today?date=2026-01-04',
      { headers: { Cookie: cookie } },
      env,
    );
    expect(todayRes.status).toBe(200);
    const todayBody = (await todayRes.json()) as {
      habits: Array<{
        id: string;
        currentStreak: number;
        todayEntry: { status: string; count: number | null } | null;
      }>;
    };
    const lcToday = todayBody.habits.find((h) => h.id === habit.id);
    expect(lcToday?.todayEntry?.status).toBe('success');
    expect(lcToday?.todayEntry?.count).toBe(0);
    expect(lcToday?.currentStreak).toBe(4);

    // /:id/entries should also treat 2026-01-01..2026-01-04 as success (count 0) while 2025-12-31 remains open
    const entriesRes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-01-04&days=7`,
      { headers: { Cookie: cookie } },
      env,
    );
    expect(entriesRes.status).toBe(200);
    const entriesBody = (await entriesRes.json()) as {
      days: Array<{ date: string; status: string; count: number | null }>;
      stats: {
        currentStreak: number;
        longestStreak: number;
        completedDays30: number;
        successRate30Days: number;
      };
    };
    expect(entriesBody.stats.currentStreak).toBe(4);
    expect(entriesBody.stats.longestStreak).toBe(4);
    expect(entriesBody.stats.completedDays30).toBe(4);
    expect(entriesBody.stats.successRate30Days).toBe(100);
    expect(entriesBody.days.find((d) => d.date === '2026-01-04')?.status).toBe('success');
    expect(entriesBody.days.find((d) => d.date === '2026-01-04')?.count).toBe(0);
    expect(entriesBody.days.find((d) => d.date === '2025-12-31')?.status).toBe('open');

    // Also verify dates immediately before createdAt (e.g. 2026-05-31) are success (count 0)
    const juneEntriesRes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-06-04&days=7`,
      { headers: { Cookie: cookie } },
      env,
    );
    expect(juneEntriesRes.status).toBe(200);
    const juneEntriesBody = (await juneEntriesRes.json()) as typeof entriesBody;
    expect(juneEntriesBody.days.find((d) => d.date === '2026-05-31')?.status).toBe('success');
    expect(juneEntriesBody.days.find((d) => d.date === '2026-05-31')?.count).toBe(0);

    // Posting 350 on 2026-01-04 overrides to missed and breaks currentStreak to 0
    const failRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ date: '2026-01-04', status: 'missed', count: 350 }),
      },
      env,
    );
    expect(failRes.status).toBe(200);

    const todayAfterFailRes = await app.request(
      '/api/habits/today?date=2026-01-04',
      { headers: { Cookie: cookie } },
      env,
    );
    const todayAfterFail = (await todayAfterFailRes.json()) as typeof todayBody;
    const lcAfterFail = todayAfterFail.habits.find((h) => h.id === habit.id);
    expect(lcAfterFail?.todayEntry?.status).toBe('missed');
    expect(lcAfterFail?.todayEntry?.count).toBe(350);
    expect(lcAfterFail?.currentStreak).toBe(0);

    // Deleting the fail entry restores implicit 0 success and streak 4
    const deleteFailRes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-01-04`,
      {
        method: 'DELETE',
        headers: { ...csrfHeaders, Cookie: cookie },
      },
      env,
    );
    expect(deleteFailRes.status).toBe(200);

    const todayRestoredRes = await app.request(
      '/api/habits/today?date=2026-01-04',
      { headers: { Cookie: cookie } },
      env,
    );
    const todayRestored = (await todayRestoredRes.json()) as typeof todayBody;
    const lcRestored = todayRestored.habits.find((h) => h.id === habit.id);
    expect(lcRestored?.todayEntry?.status).toBe('success');
    expect(lcRestored?.todayEntry?.count).toBe(0);
    expect(lcRestored?.currentStreak).toBe(4);

    // Adding a comment on an untouched implicit-0 large_counter day saves status=success, count=0, note
    const lcNoteRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          date: '2026-01-03',
          status: 'success',
          count: 0,
          note: 'Kein extra Zucker heute',
        }),
      },
      env,
    );
    expect(lcNoteRes.status).toBe(200);
    const lcNoteBody = (await lcNoteRes.json()) as {
      entry: { status: string; count: number | null; note: string | null };
    };
    expect(lcNoteBody.entry).toMatchObject({
      status: 'success',
      count: 0,
      note: 'Kein extra Zucker heute',
    });

    // Updating count without note preserves the saved comment
    const lcUpdateCountRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          date: '2026-01-03',
          status: 'missed',
          count: 200,
        }),
      },
      env,
    );
    expect(lcUpdateCountRes.status).toBe(200);
    const lcUpdateCountBody = (await lcUpdateCountRes.json()) as {
      entry: { status: string; count: number | null; note: string | null };
    };
    expect(lcUpdateCountBody.entry).toMatchObject({
      status: 'missed',
      count: 200,
      note: 'Kein extra Zucker heute',
    });
  });

  it('treats small_counter habits as implicitly fulfilled (0 = success) and supports comments', async () => {
    const csrfHeaders = {
      Origin: TEST_ORIGIN,
      'X-Requested-With': 'fetch',
      'Content-Type': 'application/json',
    };

    const cookie = await seedUserSession(
      'sub-implicit-sc',
      'implicit-sc@example.com',
      'Implicit SC User',
    );

    const createRes = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          name: 'Süßes',
          icon: 'flame',
          color: 'rose',
          habitType: 'small_counter',
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const { habit } = (await createRes.json()) as { habit: { id: string } };

    const db = createDb(env.DB);
    const createdAtMs = Date.UTC(2026, 6, 1, 10, 0, 0); // created 2026-07-01, active from MIN_TRACKING_DATE (2026-01-01)
    await db.update(habits).set({ createdAt: createdAtMs }).where(eq(habits.id, habit.id));

    // Untouched small_counter returns implicit success (count 0) and streak 3 on /today even before createdAt
    const todayRes = await app.request(
      '/api/habits/today?date=2026-01-03',
      { headers: { Cookie: cookie } },
      env,
    );
    expect(todayRes.status).toBe(200);
    const todayBody = (await todayRes.json()) as {
      habits: Array<{
        id: string;
        currentStreak: number;
        todayEntry: { status: string; count: number | null; note: string | null } | null;
      }>;
    };
    const scToday = todayBody.habits.find((h) => h.id === habit.id);
    expect(scToday?.todayEntry?.status).toBe('success');
    expect(scToday?.todayEntry?.count).toBe(0);
    expect(scToday?.currentStreak).toBe(3);

    // /:id/entries reflects implicit 0 days from MIN_TRACKING_DATE while 2025-12-31 stays open
    const entriesRes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-01-03&days=7`,
      { headers: { Cookie: cookie } },
      env,
    );
    expect(entriesRes.status).toBe(200);
    const entriesBody = (await entriesRes.json()) as {
      days: Array<{ date: string; status: string; count: number | null }>;
      stats: { currentStreak: number; longestStreak: number; completedDays30: number };
    };
    expect(entriesBody.stats.currentStreak).toBe(3);
    expect(entriesBody.stats.completedDays30).toBe(3);
    expect(entriesBody.days.find((d) => d.date === '2026-01-02')?.status).toBe('success');
    expect(entriesBody.days.find((d) => d.date === '2026-01-02')?.count).toBe(0);
    expect(entriesBody.days.find((d) => d.date === '2025-12-31')?.status).toBe('open');

    // Save comment on implicit-0 day, then increment counter -> preserves comment, then clear comment
    const noteRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          date: '2026-01-03',
          status: 'success',
          count: 0,
          note: 'Stark geblieben',
        }),
      },
      env,
    );
    expect(noteRes.status).toBe(200);

    const failRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          date: '2026-01-03',
          status: 'missed',
          count: 2,
        }),
      },
      env,
    );
    expect(failRes.status).toBe(200);
    const failBody = (await failRes.json()) as {
      entry: { status: string; count: number | null; note: string | null };
    };
    expect(failBody.entry).toMatchObject({
      status: 'missed',
      count: 2,
      note: 'Stark geblieben',
    });

    const clearNoteRes = await app.request(
      `/api/habits/${habit.id}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({
          date: '2026-01-03',
          status: 'missed',
          count: 2,
          note: '',
        }),
      },
      env,
    );
    expect(clearNoteRes.status).toBe(200);
    const clearNoteBody = (await clearNoteRes.json()) as {
      entry: { note: string | null; count: number | null };
    };
    expect(clearNoteBody.entry.note).toBeNull();
    expect(clearNoteBody.entry.count).toBe(2);

    // Deleting the fail entry restores implicit 0 success and streak 3
    const delRes = await app.request(
      `/api/habits/${habit.id}/entries?date=2026-01-03`,
      {
        method: 'DELETE',
        headers: { ...csrfHeaders, Cookie: cookie },
      },
      env,
    );
    expect(delRes.status).toBe(200);

    const todayRestoredRes = await app.request(
      '/api/habits/today?date=2026-01-03',
      { headers: { Cookie: cookie } },
      env,
    );
    const todayRestored = (await todayRestoredRes.json()) as typeof todayBody;
    const scRestored = todayRestored.habits.find((h) => h.id === habit.id);
    expect(scRestored?.todayEntry?.status).toBe('success');
    expect(scRestored?.todayEntry?.count).toBe(0);
    expect(scRestored?.currentStreak).toBe(3);
  });
});
