import {
  BookOpen,
  Brain,
  CheckCircle2,
  Code2,
  Droplets,
  Dumbbell,
  Flame,
  Gauge,
  Hash,
  Heart,
  Leaf,
  MessageSquareText,
  Moon,
  Music,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type { HabitColor, HabitIcon, HabitType } from '@shared/schemas';

export const HABIT_TYPE_META: Record<
  HabitType,
  {
    label: string;
    shortLabel: string;
    description: string;
    icon: LucideIcon;
  }
> = {
  comment: {
    label: 'Mit Kommentar',
    shortLabel: 'Kommentar',
    description: 'Ja / Nein / Super-Fail mit optionalem Kommentar',
    icon: MessageSquareText,
  },
  small_counter: {
    label: 'Kleiner Zähler',
    shortLabel: 'Zähler (klein)',
    description: 'Kleine Werte (1, 2, 3 …) per Klick auf × / ✓ · 0 = automatisch Erfolg, mit Kommentar',
    icon: Hash,
  },
  large_counter: {
    label: 'Großer Zähler',
    shortLabel: 'Zähler (groß)',
    description: 'Zahlenfeld (z. B. 200, 350) · 0 = automatisch Erfolg, > 0 = Fail, mit Kommentar',
    icon: Gauge,
  },
};

const germanNumberFormatter = new Intl.NumberFormat('de-DE');

export function formatGermanNumber(value: number): string {
  return germanNumberFormatter.format(value);
}

export function formatCompactCount(value: number): string {
  if (value < 1000) {
    return String(value);
  }
  if (value < 10_000) {
    const k = Math.round((value / 1000) * 10) / 10;
    return `${String(k).replace('.', ',')}k`;
  }
  return `${Math.round(value / 1000)}k`;
}

export interface CounterTone {
  level: 0 | 1 | 2 | 3 | 4;
  tileClass: string;
  cellClass: string;
  badgeClass: string;
  pillClass: string;
  dotClass: string;
  textClass: string;
}

const COUNTER_HEAT_TONES: Record<1 | 2 | 3 | 4, CounterTone> = {
  1: {
    level: 1,
    tileClass: 'border-rose-400/45 bg-rose-500/[0.06]',
    cellClass: 'border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25',
    badgeClass:
      'border-rose-400/40 bg-rose-500/15 text-rose-700 dark:border-rose-500/40 dark:text-rose-300',
    pillClass: 'border-rose-500 bg-rose-500 text-white shadow-sm',
    dotClass: 'bg-rose-400 dark:bg-rose-400',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
  2: {
    level: 2,
    tileClass: 'border-rose-500/55 bg-rose-500/[0.10]',
    cellClass: 'border-rose-500/60 bg-rose-500/25 hover:bg-rose-500/35',
    badgeClass:
      'border-rose-500/50 bg-rose-500/20 text-rose-800 dark:border-rose-400/50 dark:text-rose-200',
    pillClass: 'border-rose-600 bg-rose-600 text-white shadow-sm',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    textClass: 'text-rose-800 dark:text-rose-200',
  },
  3: {
    level: 3,
    tileClass: 'border-red-500/60 bg-red-500/[0.12]',
    cellClass: 'border-red-500/65 bg-red-500/30 hover:bg-red-500/40',
    badgeClass:
      'border-red-500/50 bg-red-600/20 text-red-800 dark:border-red-400/50 dark:text-red-200',
    pillClass: 'border-red-600 bg-red-600 text-white shadow-sm',
    dotClass: 'bg-red-500 dark:bg-red-400',
    textClass: 'text-red-800 dark:text-red-200',
  },
  4: {
    level: 4,
    tileClass:
      'border-red-700/65 bg-red-600/[0.15] dark:border-red-500/65 dark:bg-red-500/[0.18]',
    cellClass:
      'border-red-600/75 bg-red-600/35 hover:bg-red-600/45 dark:border-red-500/75 dark:bg-red-500/40',
    badgeClass:
      'border-red-700/50 bg-red-600/25 font-semibold text-red-900 dark:border-red-400/50 dark:text-red-100',
    pillClass: 'border-red-700 bg-red-700 text-white shadow-sm',
    dotClass: 'bg-red-600 dark:bg-red-400',
    textClass: 'text-red-900 dark:text-red-200',
  },
};

export function getSmallCounterTone(count: number): CounterTone {
  if (count <= 0) {
    return {
      level: 0,
      tileClass: 'border-emerald-500/35 bg-emerald-500/[0.06]',
      cellClass: 'border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25',
      badgeClass:
        'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
      pillClass: 'border-emerald-600 bg-emerald-600 text-white shadow-sm',
      dotClass: 'bg-emerald-500',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    };
  }
  const level = (count >= 4 ? 4 : count) as 1 | 2 | 3 | 4;
  return COUNTER_HEAT_TONES[level];
}

export function getLargeCounterHeatLevel(count: number, maxCount: number): 1 | 2 | 3 | 4 {
  if (count <= 0) {
    return 1;
  }
  const safeMax = Math.max(1, maxCount);
  const ratio = count / safeMax;
  if (ratio <= 0.25) {
    return 1;
  }
  if (ratio <= 0.5) {
    return 2;
  }
  if (ratio <= 0.75) {
    return 3;
  }
  return 4;
}

export function getLargeCounterTone(count: number, maxCount: number): CounterTone {
  if (count <= 0) {
    return getSmallCounterTone(0);
  }
  return COUNTER_HEAT_TONES[getLargeCounterHeatLevel(count, maxCount)];
}

export const HABIT_ICON_META: Record<HabitIcon, { label: string; icon: LucideIcon }> = {
  'check-circle': { label: 'Check', icon: CheckCircle2 },
  flame: { label: 'Fokus', icon: Flame },
  'book-open': { label: 'Lesen', icon: BookOpen },
  dumbbell: { label: 'Sport', icon: Dumbbell },
  droplets: { label: 'Wasser', icon: Droplets },
  moon: { label: 'Schlaf', icon: Moon },
  sun: { label: 'Morgen', icon: Sun },
  heart: { label: 'Gesundheit', icon: Heart },
  brain: { label: 'Lernen', icon: Brain },
  leaf: { label: 'Natur', icon: Leaf },
  music: { label: 'Musik', icon: Music },
  code: { label: 'Coding', icon: Code2 },
};

export const HABIT_COLOR_META: Record<
  HabitColor,
  {
    label: string;
    swatch: string;
    dotBorder: string;
    iconBg: string;
    iconText: string;
    borderAccent: string;
  }
> = {
  emerald: {
    label: 'Smaragd',
    swatch: 'bg-emerald-500',
    dotBorder: 'border-emerald-500',
    iconBg: 'bg-emerald-500/12 dark:bg-emerald-500/20',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    borderAccent: 'border-l-emerald-500',
  },
  sky: {
    label: 'Himmel',
    swatch: 'bg-sky-500',
    dotBorder: 'border-sky-500',
    iconBg: 'bg-sky-500/12 dark:bg-sky-500/20',
    iconText: 'text-sky-600 dark:text-sky-400',
    borderAccent: 'border-l-sky-500',
  },
  violet: {
    label: 'Violett',
    swatch: 'bg-violet-500',
    dotBorder: 'border-violet-500',
    iconBg: 'bg-violet-500/12 dark:bg-violet-500/20',
    iconText: 'text-violet-600 dark:text-violet-400',
    borderAccent: 'border-l-violet-500',
  },
  amber: {
    label: 'Bernstein',
    swatch: 'bg-amber-500',
    dotBorder: 'border-amber-500',
    iconBg: 'bg-amber-500/12 dark:bg-amber-500/20',
    iconText: 'text-amber-600 dark:text-amber-400',
    borderAccent: 'border-l-amber-500',
  },
  rose: {
    label: 'Rose',
    swatch: 'bg-rose-500',
    dotBorder: 'border-rose-500',
    iconBg: 'bg-rose-500/12 dark:bg-rose-500/20',
    iconText: 'text-rose-600 dark:text-rose-400',
    borderAccent: 'border-l-rose-500',
  },
  indigo: {
    label: 'Indigo',
    swatch: 'bg-indigo-500',
    dotBorder: 'border-indigo-500',
    iconBg: 'bg-indigo-500/12 dark:bg-indigo-500/20',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    borderAccent: 'border-l-indigo-500',
  },
  teal: {
    label: 'Petrol',
    swatch: 'bg-teal-500',
    dotBorder: 'border-teal-500',
    iconBg: 'bg-teal-500/12 dark:bg-teal-500/20',
    iconText: 'text-teal-600 dark:text-teal-400',
    borderAccent: 'border-l-teal-500',
  },
  orange: {
    label: 'Orange',
    swatch: 'bg-orange-500',
    dotBorder: 'border-orange-500',
    iconBg: 'bg-orange-500/12 dark:bg-orange-500/20',
    iconText: 'text-orange-600 dark:text-orange-400',
    borderAccent: 'border-l-orange-500',
  },
};

export function HabitIconGlyph({ icon, className }: { icon: HabitIcon; className?: string }) {
  const Component = HABIT_ICON_META[icon]?.icon ?? CheckCircle2;
  return <Component className={className} aria-hidden="true" />;
}
