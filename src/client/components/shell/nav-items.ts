import { BarChart3, CalendarCheck2, Settings } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Tage', icon: CalendarCheck2 },
  { to: '/history', label: 'Statistik', icon: BarChart3 },
  { to: '/settings', label: 'Einstellungen', icon: Settings },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];

/** Exact match for "/", otherwise also matches nested paths (e.g. /history/abc). */
export function isNavItemActive(pathname: string, to: NavItem['to']): boolean {
  return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);
}
