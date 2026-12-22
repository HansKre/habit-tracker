import { and, asc, eq, isNull } from 'drizzle-orm';
import type { AppDatabase } from '../db';
import { habits, type HabitRow } from '../db/schema';

export async function findOwnedHabit(
  db: AppDatabase,
  userId: string,
  habitId: string,
): Promise<HabitRow | null> {
  const rows = await db
    .select()
    .from(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listActiveHabits(db: AppDatabase, userId: string): Promise<HabitRow[]> {
  return db
    .select()
    .from(habits)
    .where(and(eq(habits.userId, userId), isNull(habits.archivedAt)))
    .orderBy(asc(habits.createdAt));
}
