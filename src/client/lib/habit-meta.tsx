import {
  BookOpen,
  Brain,
  CheckCircle2,
  Code2,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Leaf,
  Moon,
  Music,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type { HabitColor, HabitIcon } from '@shared/schemas';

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
