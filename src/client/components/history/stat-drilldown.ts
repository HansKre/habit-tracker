import type { HabitDayRefDto, YearDayStatsDto } from '@shared/stats';

export type StatDrilldownKind = 'untracked' | 'fail' | 'superFail' | 'perfect';

export type StatDrilldownContent = {
  title: string;
  description: string;
  emptyText: string;
  /** Newest first. */
  days: HabitDayRefDto[];
};

const toDayRefs = (dates: string[]): HabitDayRefDto[] =>
  dates.map((date) => ({ date, habitIds: [] }));

const newestFirst = (days: HabitDayRefDto[]) =>
  [...days].sort((a, b) => b.date.localeCompare(a.date));

export function getStatDrilldownContent(
  kind: StatDrilldownKind,
  stats: YearDayStatsDto,
): StatDrilldownContent {
  switch (kind) {
    case 'untracked':
      return {
        title: 'Offene Tage',
        description: 'Tage ohne einen einzigen erfassten Habit.',
        emptyText: 'Alle Tage sind erfasst.',
        days: newestFirst(toDayRefs(stats.untrackedDates)),
      };
    case 'fail':
      return {
        title: 'Fehltage',
        description: 'Tage mit mindestens einem nicht erfolgreichen Habit (inkl. Zähler > 0).',
        emptyText: 'Keine Fehltage – stark!',
        days: newestFirst(stats.failDays),
      };
    case 'superFail':
      return {
        title: 'Super-Fails',
        description: 'Tage mit mindestens einem Super-Fail.',
        emptyText: 'Keine Super-Fails.',
        days: newestFirst(stats.superFailDays),
      };
    case 'perfect':
      return {
        title: 'Perfekte Tage',
        description: 'Tage, an denen alle aktiven Habits erfolgreich waren.',
        emptyText: 'Noch keine perfekten Tage.',
        days: newestFirst(toDayRefs(stats.perfectDates)),
      };
  }
}
