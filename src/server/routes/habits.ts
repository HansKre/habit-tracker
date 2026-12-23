import { and, asc, count, eq, gte, inArray, isNotNull, lte } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  calendarQuerySchema,
  createHabitSchema,
  daysFeedQuerySchema,
  HABIT_COLORS,
  HABIT_ICONS,
  HABIT_TYPE_CHANGE_REQUIRES_CONVERSION,
  HABIT_TYPES,
  MIN_TRACKING_DATE,
  MIN_TRACKING_YEAR,
  updateHabitSchema,
  type CalendarEntryDto,
  type DayFeedItemDto,
  type EntryStatus,
  type HabitDto,
  type HabitEntryDto,
  type HabitType,
} from '@shared/schemas';
import {
  buildDescendingDatePage,
  formatUtcMsToDateKey,
  getUtcDateKey,
  isCounterHabitType,
} from '@shared/stats';
import type { AppDatabase } from '../db';
import { habitEntries, habits, type HabitEntryRow, type HabitRow } from '../db/schema';
import { serverDeleteEntryQuerySchema, serverUpsertEntrySchema } from '../lib/entry-date';
import { pickEnum } from '../lib/enum';
import { findOwnedHabit, listActiveHabits } from '../lib/habits-repo';
import { validate } from '../lib/validator';
import { requireAuth } from '../middleware/auth';
import type { AuthedEnv } from '../types';

const HABIT_NOT_FOUND = 'Habit wurde nicht gefunden.';

const listHabitsQuerySchema = z.object({
  archived: z.enum(['true', 'false']).optional(),
});

function toHabitType(value: string | null | undefined): HabitType {
  return pickEnum(HABIT_TYPES, value, 'comment');
}

function toHabitDto(row: HabitRow): HabitDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: pickEnum(HABIT_ICONS, row.icon, 'check-circle'),
    color: pickEnum(HABIT_COLORS, row.color, 'emerald'),
    targetType: row.targetType,
    habitType: toHabitType(row.habitType),
    archivedAt: row.archivedAt,
    trackingStartDate: row.trackingStartDate ?? formatUtcMsToDateKey(row.createdAt),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toEntryDto(row: HabitEntryRow): HabitEntryDto {
  return {
    id: row.id,
    habitId: row.habitId,
    date: row.date,
    status: row.status,
    count: row.count ?? null,
    note: row.note,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function countHabitEntries(db: AppDatabase, habitId: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(habitEntries)
    .where(eq(habitEntries.habitId, habitId));
  return rows[0]?.value ?? 0;
}

/**
 * Statements that rewrite a habit's entries so they stay valid for the new type.
 * comment→counter: success→0, missed→1, super_fail→missed/1. counter→comment: drop counts.
 */
function buildEntryConversion(
  db: AppDatabase,
  habitId: string,
  from: HabitType,
  to: HabitType,
  now: number,
): BatchItem<'sqlite'>[] {
  const fromCounter = isCounterHabitType(from);
  const toCounter = isCounterHabitType(to);
  const ofHabitWithStatus = (statuses: EntryStatus[]) =>
    and(eq(habitEntries.habitId, habitId), inArray(habitEntries.status, statuses));

  if (!fromCounter && toCounter) {
    return [
      db
        .update(habitEntries)
        .set({ count: 0, updatedAt: now })
        .where(ofHabitWithStatus(['success'])),
      db
        .update(habitEntries)
        .set({ status: 'missed', count: 1, updatedAt: now })
        .where(ofHabitWithStatus(['missed', 'super_fail'])),
    ];
  }

  if (fromCounter && !toCounter) {
    return [
      db
        .update(habitEntries)
        .set({ count: null, updatedAt: now })
        .where(eq(habitEntries.habitId, habitId)),
    ];
  }

  return [];
}

export const habitRoutes = new Hono<AuthedEnv>()
  .use('*', requireAuth)
  .get('/', validate('query', listHabitsQuerySchema), async (c) => {
    const { user, db } = c.var;
    const showArchived = c.req.valid('query').archived === 'true';

    const rows = showArchived
      ? await db
          .select()
          .from(habits)
          .where(and(eq(habits.userId, user.id), isNotNull(habits.archivedAt)))
          .orderBy(asc(habits.createdAt))
      : await listActiveHabits(db, user.id);

    return c.json({ habits: rows.map(toHabitDto) }, 200);
  })
  .get('/days', validate('query', daysFeedQuerySchema), async (c) => {
    const { user, db } = c.var;
    const { cursor, limit, minDate } = c.req.valid('query');
    const fromDate = cursor ?? getUtcDateKey();
    const effectiveMinDate = minDate ?? MIN_TRACKING_DATE;

    const activeHabits = await listActiveHabits(db, user.id);
    const habitDtos = activeHabits.map(toHabitDto);
    const { dates, nextCursor } = buildDescendingDatePage(fromDate, limit, effectiveMinDate);
    const oldestDate = dates[dates.length - 1];

    if (oldestDate === undefined) {
      const days: DayFeedItemDto[] = [];
      return c.json({ habits: habitDtos, days, nextCursor: null }, 200);
    }

    const activeHabitIds = activeHabits.map((h) => h.id);
    const entryRows =
      activeHabitIds.length > 0
        ? await db
            .select()
            .from(habitEntries)
            .where(
              and(
                eq(habitEntries.userId, user.id),
                inArray(habitEntries.habitId, activeHabitIds),
                gte(habitEntries.date, oldestDate),
                lte(habitEntries.date, fromDate),
              ),
            )
        : [];

    const entriesByDateMap = new Map<string, Record<string, HabitEntryDto>>();
    for (const row of entryRows) {
      const record = entriesByDateMap.get(row.date) ?? {};
      record[row.habitId] = toEntryDto(row);
      entriesByDateMap.set(row.date, record);
    }

    const days: DayFeedItemDto[] = dates.map((date) => ({
      date,
      entries: entriesByDateMap.get(date) ?? {},
    }));

    return c.json({ habits: habitDtos, days, nextCursor }, 200);
  })
  .get('/calendar', validate('query', calendarQuerySchema), async (c) => {
    const { user, db } = c.var;
    const { year: yearParam } = c.req.valid('query');
    const currentYear = Number(getUtcDateKey().slice(0, 4));
    const year = Math.max(MIN_TRACKING_YEAR, yearParam ?? currentYear);
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;

    const [allHabits, entryRows] = await Promise.all([
      db.select().from(habits).where(eq(habits.userId, user.id)).orderBy(asc(habits.createdAt)),
      db
        .select({
          habitId: habitEntries.habitId,
          date: habitEntries.date,
          status: habitEntries.status,
          count: habitEntries.count,
          note: habitEntries.note,
        })
        .from(habitEntries)
        .where(
          and(
            eq(habitEntries.userId, user.id),
            gte(habitEntries.date, from),
            lte(habitEntries.date, to),
          ),
        ),
    ]);

    const entriesByDate: Record<string, CalendarEntryDto[]> = {};
    const habitIdsWithEntries = new Set<string>();

    for (const row of entryRows) {
      habitIdsWithEntries.add(row.habitId);
      const list = entriesByDate[row.date] ?? [];
      list.push({
        habitId: row.habitId,
        status: row.status,
        count: row.count ?? null,
        note: row.note,
      });
      entriesByDate[row.date] = list;
    }

    const relevantHabits = allHabits.filter(
      (habit) => habit.archivedAt === null || habitIdsWithEntries.has(habit.id),
    );

    return c.json({ year, habits: relevantHabits.map(toHabitDto), entriesByDate }, 200);
  })
  .post('/', validate('json', createHabitSchema), async (c) => {
    const { user, db } = c.var;
    const body = c.req.valid('json');
    const now = Date.now();

    const newRow: HabitRow = {
      id: crypto.randomUUID(),
      userId: user.id,
      name: body.name,
      description: body.description,
      icon: body.icon,
      color: body.color,
      targetType: 'daily',
      habitType: body.habitType,
      archivedAt: null,
      trackingStartDate: body.trackingStartDate ?? formatUtcMsToDateKey(now),
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(habits).values(newRow);
    return c.json({ habit: toHabitDto(newRow) }, 201);
  })
  .patch('/:id', validate('json', updateHabitSchema), async (c) => {
    const { user, db } = c.var;
    const habitId = c.req.param('id');
    const body = c.req.valid('json');

    const existing = await findOwnedHabit(db, user.id, habitId);
    if (!existing) {
      return c.json({ error: HABIT_NOT_FOUND }, 404);
    }

    const currentType = toHabitType(existing.habitType);
    const nextType = body.habitType ?? currentType;
    // Only comment↔counter changes rewrite entries; small↔large keeps data as-is.
    const needsConversion = isCounterHabitType(nextType) !== isCounterHabitType(currentType);

    if (needsConversion && body.convertEntries !== true) {
      const affectedEntries = await countHabitEntries(db, habitId);
      if (affectedEntries > 0) {
        return c.json(
          {
            error: 'Beim Ändern des Typs werden bestehende Einträge umgewandelt.',
            code: HABIT_TYPE_CHANGE_REQUIRES_CONVERSION,
            affectedEntries,
          },
          409,
        );
      }
    }

    const now = Date.now();
    const nextArchivedAt =
      body.archived === undefined ? existing.archivedAt : body.archived ? now : null;

    const updateHabit = db
      .update(habits)
      .set({
        name: body.name ?? existing.name,
        description: body.description === undefined ? existing.description : body.description,
        icon: body.icon ?? existing.icon,
        color: body.color ?? existing.color,
        habitType: nextType,
        archivedAt: nextArchivedAt,
        trackingStartDate: body.trackingStartDate ?? existing.trackingStartDate,
        updatedAt: now,
      })
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .returning();

    const conversion = needsConversion
      ? buildEntryConversion(db, habitId, currentType, nextType, now)
      : [];
    const results = await db.batch([updateHabit, ...conversion]);
    const updated = results[0][0];
    if (!updated) {
      return c.json({ error: HABIT_NOT_FOUND }, 404);
    }

    return c.json({ habit: toHabitDto(updated) }, 200);
  })
  .delete('/:id', async (c) => {
    const { user, db } = c.var;
    const habitId = c.req.param('id');

    const deleted = await db
      .delete(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .returning({ id: habits.id });

    if (deleted.length === 0) {
      return c.json({ error: HABIT_NOT_FOUND }, 404);
    }
    return c.json({ ok: true }, 200);
  })
  .post('/:id/entries', validate('json', serverUpsertEntrySchema), async (c) => {
    const { user, db } = c.var;
    const habitId = c.req.param('id');
    const body = c.req.valid('json');

    const habit = await findOwnedHabit(db, user.id, habitId);
    if (!habit) {
      return c.json({ error: HABIT_NOT_FOUND }, 404);
    }

    const habitType = toHabitType(habit.habitType);
    let normalizedStatus: EntryStatus;
    let normalizedCount: number | null;

    if (isCounterHabitType(habitType)) {
      if (body.status === 'super_fail') {
        return c.json({ error: 'Super-Fail ist für Zähler-Habits nicht verfügbar.' }, 400);
      }
      if (typeof body.count === 'number') {
        normalizedCount = body.count;
        normalizedStatus = normalizedCount === 0 ? 'success' : 'missed';
      } else {
        normalizedStatus = body.status;
        normalizedCount = body.status === 'success' ? 0 : 1;
      }
    } else {
      // Comment habits never store counts.
      normalizedStatus = body.status;
      normalizedCount = null;
    }

    const now = Date.now();
    const savedRows = await db
      .insert(habitEntries)
      .values({
        id: crypto.randomUUID(),
        habitId,
        userId: user.id,
        date: body.date,
        status: normalizedStatus,
        count: normalizedCount,
        note: body.note ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [habitEntries.habitId, habitEntries.date],
        set: {
          status: normalizedStatus,
          count: normalizedCount,
          ...(body.note !== undefined ? { note: body.note } : {}),
          updatedAt: now,
        },
      })
      .returning();

    const saved = savedRows[0];
    if (!saved) {
      return c.json({ error: 'Eintrag konnte nicht gespeichert werden.' }, 500);
    }

    return c.json({ entry: toEntryDto(saved) }, 200);
  })
  .delete('/:id/entries', validate('query', serverDeleteEntryQuerySchema), async (c) => {
    const { user, db } = c.var;
    const habitId = c.req.param('id');
    const { date } = c.req.valid('query');

    const habit = await findOwnedHabit(db, user.id, habitId);
    if (!habit) {
      return c.json({ error: HABIT_NOT_FOUND }, 404);
    }

    await db
      .delete(habitEntries)
      .where(
        and(
          eq(habitEntries.habitId, habitId),
          eq(habitEntries.userId, user.id),
          eq(habitEntries.date, date),
        ),
      );

    return c.json({ ok: true }, 200);
  });
