import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lte } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  calendarQuerySchema,
  createHabitSchema,
  daysFeedQuerySchema,
  deleteEntryQuerySchema,
  entriesQuerySchema,
  HABIT_COLORS,
  HABIT_ICONS,
  HABIT_TYPES,
  MIN_TRACKING_DATE,
  todayQuerySchema,
  trackedDatesQuerySchema,
  updateHabitSchema,
  upsertEntrySchema,
  type CalendarEntryDto,
  type DayFeedItemDto,
  type EntryStatus,
  type HabitColor,
  type HabitDto,
  type HabitEntryDto,
  type HabitIcon,
  type HabitTodayDto,
  type HabitType,
  type TrackedDateSummaryDto,
} from '@shared/schemas';
import {
  buildDateRange,
  buildDescendingDatePage,
  calculateCurrentStreak,
  calculateHabitStats,
  formatUtcMsToDateKey,
  getUtcDateKey,
  isCounterHabitType,
  isImplicitCounterSuccessDate,
  shiftDateKey,
} from '@shared/stats';
import { habitEntries, habits, type HabitEntryRow, type HabitRow } from '../db/schema';
import { validate } from '../lib/validator';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types';

const listHabitsQuerySchema = z.object({
  archived: z.enum(['true', 'false']).optional(),
});

const deleteHabitQuerySchema = z.object({
  permanent: z.enum(['true', 'false']).optional(),
});

function toHabitIcon(value: string | null): HabitIcon {
  if (value && (HABIT_ICONS as readonly string[]).includes(value)) {
    return value as HabitIcon;
  }
  return 'check-circle';
}

function toHabitColor(value: string | null): HabitColor {
  if (value && (HABIT_COLORS as readonly string[]).includes(value)) {
    return value as HabitColor;
  }
  return 'emerald';
}

function toHabitType(value: string | null | undefined): HabitType {
  if (value && (HABIT_TYPES as readonly string[]).includes(value)) {
    return value as HabitType;
  }
  return 'comment';
}

function toHabitDto(row: HabitRow): HabitDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: toHabitIcon(row.icon),
    color: toHabitColor(row.color),
    targetType: row.targetType,
    habitType: toHabitType(row.habitType),
    archivedAt: row.archivedAt,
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

export const habitRoutes = new Hono<AppEnv>()
  .use('*', requireAuth)
  .get('/', validate('query', listHabitsQuerySchema), async (c) => {
    const user = c.var.user!;
    const { archived } = c.req.valid('query');
    const showArchived = archived === 'true';

    const rows = await c.var.db
      .select()
      .from(habits)
      .where(
        and(
          eq(habits.userId, user.id),
          showArchived ? isNotNull(habits.archivedAt) : isNull(habits.archivedAt),
        ),
      )
      .orderBy(asc(habits.createdAt));

    return c.json({ habits: rows.map(toHabitDto) }, 200);
  })
  .get('/today', validate('query', todayQuerySchema), async (c) => {
    const user = c.var.user!;
    const { date } = c.req.valid('query');
    const referenceDate = date ?? getUtcDateKey();

    const activeHabits = await c.var.db
      .select()
      .from(habits)
      .where(and(eq(habits.userId, user.id), isNull(habits.archivedAt)))
      .orderBy(asc(habits.createdAt));

    if (activeHabits.length === 0) {
      return c.json({ date: referenceDate, habits: [] as HabitTodayDto[] }, 200);
    }

    const habitIds = activeHabits.map((h) => h.id);
    const lookbackDate = shiftDateKey(referenceDate, -90);

    const recentEntries = await c.var.db
      .select()
      .from(habitEntries)
      .where(
        and(
          eq(habitEntries.userId, user.id),
          inArray(habitEntries.habitId, habitIds),
          gte(habitEntries.date, lookbackDate),
          lte(habitEntries.date, referenceDate),
        ),
      );

    const entriesByHabit = new Map<string, HabitEntryRow[]>();
    for (const entry of recentEntries) {
      const list = entriesByHabit.get(entry.habitId) ?? [];
      list.push(entry);
      entriesByHabit.set(entry.habitId, list);
    }

    const result: HabitTodayDto[] = activeHabits.map((habit) => {
      const habitDto = toHabitDto(habit);
      const list = entriesByHabit.get(habit.id) ?? [];
      const statusByDate = new Map<string, EntryStatus>();
      let todayRow: HabitEntryRow | undefined;

      for (const item of list) {
        statusByDate.set(item.date, item.status);
        if (item.date === referenceDate) {
          todayRow = item;
        }
      }

      if (isCounterHabitType(habitDto.habitType)) {
        const rawStart = formatUtcMsToDateKey(habit.createdAt);
        const startDate = rawStart < MIN_TRACKING_DATE ? MIN_TRACKING_DATE : rawStart;
        const rangeStart = startDate > lookbackDate ? startDate : lookbackDate;
        for (const d of buildDateRange(rangeStart, referenceDate)) {
          if (!statusByDate.has(d)) {
            statusByDate.set(d, 'success');
          }
        }
      }

      const todayEntry: HabitEntryDto | null = todayRow
        ? toEntryDto(todayRow)
        : isImplicitCounterSuccessDate(habitDto, referenceDate, referenceDate)
          ? {
              id: `implicit-${habit.id}-${referenceDate}`,
              habitId: habit.id,
              date: referenceDate,
              status: 'success',
              count: 0,
              note: null,
              createdAt: habit.createdAt,
              updatedAt: habit.updatedAt,
            }
          : null;

      return {
        ...habitDto,
        todayEntry,
        currentStreak: calculateCurrentStreak(statusByDate, referenceDate),
      };
    });

    return c.json({ date: referenceDate, habits: result }, 200);
  })
  .get('/days', validate('query', daysFeedQuerySchema), async (c) => {
    const user = c.var.user!;
    const { cursor, limit, minDate } = c.req.valid('query');
    const fromDate = cursor ?? getUtcDateKey();
    const effectiveMinDate = minDate ?? MIN_TRACKING_DATE;

    const activeHabits = await c.var.db
      .select()
      .from(habits)
      .where(and(eq(habits.userId, user.id), isNull(habits.archivedAt)))
      .orderBy(asc(habits.createdAt));

    const habitDtos = activeHabits.map(toHabitDto);
    const { dates, nextCursor } = buildDescendingDatePage(fromDate, limit, effectiveMinDate);

    if (dates.length === 0) {
      return c.json(
        {
          habits: habitDtos,
          days: [] as DayFeedItemDto[],
          nextCursor: null,
        },
        200,
      );
    }

    const oldestDate = dates[dates.length - 1]!;
    const activeHabitIds = activeHabits.map((h) => h.id);

    const entryRows =
      activeHabitIds.length > 0
        ? await c.var.db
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

    return c.json(
      {
        habits: habitDtos,
        days,
        nextCursor,
      },
      200,
    );
  })
  .get('/tracked-dates', validate('query', trackedDatesQuerySchema), async (c) => {
    const user = c.var.user!;
    const { from, to } = c.req.valid('query');

    const rows = await c.var.db
      .select({
        date: habitEntries.date,
        status: habitEntries.status,
      })
      .from(habitEntries)
      .where(
        and(
          eq(habitEntries.userId, user.id),
          gte(habitEntries.date, from),
          lte(habitEntries.date, to),
        ),
      );

    const countsByDate: Record<string, TrackedDateSummaryDto> = {};
    for (const row of rows) {
      const existing = countsByDate[row.date] ?? {
        total: 0,
        success: 0,
        missed: 0,
        superFail: 0,
      };
      existing.total += 1;
      if (row.status === 'success') {
        existing.success += 1;
      } else if (row.status === 'super_fail') {
        existing.superFail += 1;
      } else {
        existing.missed += 1;
      }
      countsByDate[row.date] = existing;
    }

    return c.json({ from, to, countsByDate }, 200);
  })
  .get('/calendar', validate('query', calendarQuerySchema), async (c) => {
    const user = c.var.user!;
    const { year: yearParam } = c.req.valid('query');
    const currentYear = Number(getUtcDateKey().slice(0, 4));
    const year = Math.max(2026, yearParam ?? currentYear);
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;

    const [allHabits, entryRows] = await Promise.all([
      c.var.db
        .select()
        .from(habits)
        .where(eq(habits.userId, user.id))
        .orderBy(asc(habits.createdAt)),
      c.var.db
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

    return c.json(
      {
        year,
        habits: relevantHabits.map(toHabitDto),
        entriesByDate,
      },
      200,
    );
  })
  .post('/', validate('json', createHabitSchema), async (c) => {
    const user = c.var.user!;
    const body = c.req.valid('json');
    const now = Date.now();
    const id = crypto.randomUUID();

    const newRow = {
      id,
      userId: user.id,
      name: body.name,
      description: body.description,
      icon: body.icon,
      color: body.color,
      targetType: 'daily',
      habitType: body.habitType,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    await c.var.db.insert(habits).values(newRow);
    return c.json({ habit: toHabitDto(newRow) }, 201);
  })
  .patch('/:id', validate('json', updateHabitSchema), async (c) => {
    const user = c.var.user!;
    const habitId = c.req.param('id');
    const body = c.req.valid('json');

    const existingRows = await c.var.db
      .select()
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .limit(1);

    const existing = existingRows[0];
    if (!existing) {
      return c.json({ error: 'Habit wurde nicht gefunden.' }, 404);
    }

    const now = Date.now();
    const nextArchivedAt =
      body.archived === undefined ? existing.archivedAt : body.archived ? now : null;

    const updated = {
      name: body.name ?? existing.name,
      description: body.description === undefined ? existing.description : body.description,
      icon: body.icon ?? existing.icon,
      color: body.color ?? existing.color,
      habitType: body.habitType ?? existing.habitType,
      archivedAt: nextArchivedAt,
      updatedAt: now,
    };

    await c.var.db
      .update(habits)
      .set(updated)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)));

    return c.json(
      {
        habit: toHabitDto({
          ...existing,
          ...updated,
        }),
      },
      200,
    );
  })
  .delete('/:id', validate('query', deleteHabitQuerySchema), async (c) => {
    const user = c.var.user!;
    const habitId = c.req.param('id');
    const { permanent: permanentParam } = c.req.valid('query');
    const permanent = permanentParam === 'true';

    const existingRows = await c.var.db
      .select({ id: habits.id })
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .limit(1);

    if (!existingRows[0]) {
      return c.json({ error: 'Habit wurde nicht gefunden.' }, 404);
    }

    if (permanent) {
      await c.var.db
        .delete(habits)
        .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)));
      return c.json({ ok: true, permanent: true }, 200);
    }

    const now = Date.now();
    await c.var.db
      .update(habits)
      .set({ archivedAt: now, updatedAt: now })
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)));

    return c.json({ ok: true, permanent: false }, 200);
  })
  .get('/:id/entries', validate('query', entriesQuerySchema), async (c) => {
    const user = c.var.user!;
    const habitId = c.req.param('id');
    const { days, date } = c.req.valid('query');
    const referenceDate = date ?? getUtcDateKey();

    const habitRows = await c.var.db
      .select()
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .limit(1);

    const habit = habitRows[0];
    if (!habit) {
      return c.json({ error: 'Habit wurde nicht gefunden.' }, 404);
    }

    const entryRows = await c.var.db
      .select()
      .from(habitEntries)
      .where(and(eq(habitEntries.habitId, habitId), eq(habitEntries.userId, user.id)))
      .orderBy(desc(habitEntries.date))
      .limit(365);

    const entryDtos = entryRows.map(toEntryDto);
    const history = calculateHabitStats(entryDtos, referenceDate, habit.createdAt, days, {
      habitType: toHabitType(habit.habitType),
      archivedAt: habit.archivedAt,
    });

    return c.json(
      {
        habit: toHabitDto(habit),
        entries: entryDtos,
        days: history.days,
        stats: history.stats,
      },
      200,
    );
  })
  .post('/:id/entries', validate('json', upsertEntrySchema), async (c) => {
    const user = c.var.user!;
    const habitId = c.req.param('id');
    const body = c.req.valid('json');

    const habitRows = await c.var.db
      .select({ id: habits.id, habitType: habits.habitType })
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .limit(1);

    const habit = habitRows[0];
    if (!habit) {
      return c.json({ error: 'Habit wurde nicht gefunden.' }, 404);
    }

    const habitType = toHabitType(habit.habitType);
    let normalizedStatus: EntryStatus;
    let normalizedCount: number | null | undefined;

    if (habitType !== 'comment') {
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
      normalizedStatus = body.status;
      normalizedCount = body.count === undefined ? undefined : body.count;
    }

    const now = Date.now();
    const id = crypto.randomUUID();
    const insertNote = body.note ?? null;

    await c.var.db
      .insert(habitEntries)
      .values({
        id,
        habitId,
        userId: user.id,
        date: body.date,
        status: normalizedStatus,
        count: normalizedCount ?? null,
        note: insertNote,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [habitEntries.habitId, habitEntries.date],
        set: {
          status: normalizedStatus,
          ...(body.note !== undefined ? { note: body.note } : {}),
          ...(normalizedCount !== undefined ? { count: normalizedCount } : {}),
          updatedAt: now,
        },
      });

    const savedRows = await c.var.db
      .select()
      .from(habitEntries)
      .where(
        and(
          eq(habitEntries.habitId, habitId),
          eq(habitEntries.userId, user.id),
          eq(habitEntries.date, body.date),
        ),
      )
      .limit(1);

    const saved = savedRows[0];
    if (!saved) {
      return c.json({ error: 'Eintrag konnte nicht gespeichert werden.' }, 500);
    }

    return c.json({ entry: toEntryDto(saved) }, 200);
  })
  .delete('/:id/entries', validate('query', deleteEntryQuerySchema), async (c) => {
    const user = c.var.user!;
    const habitId = c.req.param('id');
    const { date } = c.req.valid('query');

    const habitRows = await c.var.db
      .select({ id: habits.id })
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .limit(1);

    if (!habitRows[0]) {
      return c.json({ error: 'Habit wurde nicht gefunden.' }, 404);
    }

    await c.var.db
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
