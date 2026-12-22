import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HABIT_TYPE_CHANGE_REQUIRES_CONVERSION } from '@shared/schemas';
import { createApp } from '@server/index';
import type { EnvBindings } from '@server/types';
import { createTestEnv, csrfHeaders, seedUserSession, type TestEnv } from './helpers/test-env';

type Entry = { habitId: string; status: string; count: number | null; note: string | null };

describe('habit routes: type conversion, counts, removed endpoints', () => {
  let testEnv: TestEnv;
  let env: EnvBindings;
  let cookie = '';
  const { app } = createApp();

  beforeAll(async () => {
    testEnv = await createTestEnv();
    env = testEnv.env;
    cookie = await seedUserSession(env, 'sub-habits', 'habits@example.com', 'Habits');
  });

  afterAll(async () => {
    await testEnv.dispose();
  });

  async function createHabit(habitType: string): Promise<string> {
    const res = await app.request(
      '/api/habits',
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify({ name: `H ${habitType}`, habitType }),
      },
      env,
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { habit: { id: string } };
    return body.habit.id;
  }

  async function upsert(habitId: string, payload: Record<string, unknown>) {
    const res = await app.request(
      `/api/habits/${habitId}/entries`,
      {
        method: 'POST',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify(payload),
      },
      env,
    );
    expect(res.status).toBe(200);
    return ((await res.json()) as { entry: Entry }).entry;
  }

  function patch(habitId: string, payload: Record<string, unknown>) {
    return app.request(
      `/api/habits/${habitId}`,
      {
        method: 'PATCH',
        headers: { ...csrfHeaders, Cookie: cookie },
        body: JSON.stringify(payload),
      },
      env,
    );
  }

  async function entriesOf(habitId: string): Promise<Record<string, Entry>> {
    const res = await app.request(
      '/api/habits/calendar?year=2026',
      { headers: { Cookie: cookie } },
      env,
    );
    const body = (await res.json()) as { entriesByDate: Record<string, Entry[]> };
    const result: Record<string, Entry> = {};
    for (const [date, list] of Object.entries(body.entriesByDate)) {
      const match = list.find((e) => e.habitId === habitId);
      if (match) {
        result[date] = match;
      }
    }
    return result;
  }

  it('ignores count for comment habits', async () => {
    const habitId = await createHabit('comment');
    const entry = await upsert(habitId, { date: '2026-03-01', status: 'success', count: 5 });
    expect(entry.count).toBeNull();
  });

  it('requires confirmation, then converts comment → counter entries', async () => {
    const habitId = await createHabit('comment');
    await upsert(habitId, { date: '2026-03-01', status: 'success' });
    await upsert(habitId, { date: '2026-03-02', status: 'missed', note: 'n' });
    await upsert(habitId, { date: '2026-03-03', status: 'super_fail' });

    const blocked = await patch(habitId, { habitType: 'small_counter' });
    expect(blocked.status).toBe(409);
    const blockedBody = (await blocked.json()) as { code: string; affectedEntries: number };
    expect(blockedBody.code).toBe(HABIT_TYPE_CHANGE_REQUIRES_CONVERSION);
    expect(blockedBody.affectedEntries).toBe(3);

    const ok = await patch(habitId, { habitType: 'small_counter', convertEntries: true });
    expect(ok.status).toBe(200);
    const okBody = (await ok.json()) as { habit: { habitType: string } };
    expect(okBody.habit.habitType).toBe('small_counter');

    const entries = await entriesOf(habitId);
    expect(entries['2026-03-01']).toMatchObject({ status: 'success', count: 0 });
    expect(entries['2026-03-02']).toMatchObject({ status: 'missed', count: 1, note: 'n' });
    expect(entries['2026-03-03']).toMatchObject({ status: 'missed', count: 1 });
  });

  it('converts counter → comment by dropping counts', async () => {
    const habitId = await createHabit('large_counter');
    await upsert(habitId, { date: '2026-03-01', status: 'missed', count: 250 });
    await upsert(habitId, { date: '2026-03-02', status: 'success', count: 0 });

    expect((await patch(habitId, { habitType: 'comment' })).status).toBe(409);
    expect((await patch(habitId, { habitType: 'comment', convertEntries: true })).status).toBe(200);

    const entries = await entriesOf(habitId);
    expect(entries['2026-03-01']).toMatchObject({ status: 'missed', count: null });
    expect(entries['2026-03-02']).toMatchObject({ status: 'success', count: null });
  });

  it('changes small ↔ large counter without confirmation or data change', async () => {
    const habitId = await createHabit('small_counter');
    await upsert(habitId, { date: '2026-03-01', status: 'missed', count: 2 });
    expect((await patch(habitId, { habitType: 'large_counter' })).status).toBe(200);
    const entries = await entriesOf(habitId);
    expect(entries['2026-03-01']).toMatchObject({ status: 'missed', count: 2 });
  });

  it('allows type change without confirmation when no entries exist', async () => {
    const habitId = await createHabit('comment');
    expect((await patch(habitId, { habitType: 'small_counter' })).status).toBe(200);
  });

  it('DELETE /:id deletes permanently', async () => {
    const habitId = await createHabit('comment');
    const res = await app.request(
      `/api/habits/${habitId}`,
      { method: 'DELETE', headers: { ...csrfHeaders, Cookie: cookie } },
      env,
    );
    expect(res.status).toBe(200);
    const archived = await app.request(
      '/api/habits?archived=true',
      { headers: { Cookie: cookie } },
      env,
    );
    const body = (await archived.json()) as { habits: Array<{ id: string }> };
    expect(body.habits.some((h) => h.id === habitId)).toBe(false);
    expect((await patch(habitId, { name: 'x' })).status).toBe(404);
  });

  it('removed endpoints return 404', async () => {
    const habitId = await createHabit('comment');
    for (const path of [
      '/api/habits/today',
      '/api/habits/tracked-dates?from=2026-01-01&to=2026-12-31',
      `/api/habits/${habitId}/entries`,
    ]) {
      const res = await app.request(path, { headers: { Cookie: cookie } }, env);
      expect(res.status).toBe(404);
    }
  });
});
