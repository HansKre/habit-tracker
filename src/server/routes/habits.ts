import { and, asc, desc, eq, gte, inArray, isNotNull, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  createHabitSchema,
  entriesQuerySchema,
  HABIT_COLORS,
  HABIT_ICONS,
  todayQuerySchema,
  updateHabitSchema,
  upsertEntrySchema,
  type EntryStatus,
  type HabitColor,
  type HabitDto,
  type HabitEntryDto,
  type HabitIcon,
  type HabitTodayDto,
} from '@shared/schemas';
import {
  calculateCurrentStreak,
  calculateHabitStats,
  getUtcDateKey,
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

function toHabitDto(row: HabitRow): HabitDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: toHabitIcon(row.icon),
    color: toHabitColor(row.color),
    targetType: row.targetType,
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
        ),
      );

    const entriesByHabit = new Map<string, HabitEntryRow[]>();
    for (const entry of recentEntries) {
      const list = entriesByHabit.get(entry.habitId) ?? [];
      list.push(entry);
      entriesByHabit.set(entry.habitId, list);
    }

    const result: HabitTodayDto[] = activeHabits.map((habit) => {
      const list = entriesByHabit.get(habit.id) ?? [];
      const statusByDate = new Map<string, EntryStatus>();
      let todayRow: HabitEntryRow | undefined;

      for (const item of list) {
        statusByDate.set(item.date, item.status);
        if (item.date === referenceDate) {
          todayRow = item;
        }
      }

      return {
        ...toHabitDto(habit),
        todayEntry: todayRow ? toEntryDto(todayRow) : null,
        currentStreak: calculateCurrentStreak(statusByDate, referenceDate),
      };
    });

    return c.json({ date: referenceDate, habits: result }, 200);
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
    const history = calculateHabitStats(entryDtos, referenceDate, habit.createdAt, days);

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
      .select({ id: habits.id })
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, user.id)))
      .limit(1);

    if (!habitRows[0]) {
      return c.json({ error: 'Habit wurde nicht gefunden.' }, 404);
    }

    const now = Date.now();
    const id = crypto.randomUUID();
    const note = body.note ?? null;

    await c.var.db
      .insert(habitEntries)
      .values({
        id,
        habitId,
        userId: user.id,
        date: body.date,
        status: body.status,
        note,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [habitEntries.habitId, habitEntries.date],
        set: {
          status: body.status,
          note,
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
  });
