import { useEffect } from 'react';
import { useAtom, useAtomValue } from 'jotai';
import { THEME_COLOR_DARK, THEME_COLOR_LIGHT } from '@shared/pwa';
import {
  resolvedThemeAtom,
  themeModeAtom,
  type ResolvedTheme,
  type ThemeMode,
} from '@/state/theme';

export type { ThemeMode };

export type ThemeState = {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => void;
};

export function useTheme(): ThemeState {
  const [theme, setTheme] = useAtom(themeModeAtom);
  const resolvedTheme = useAtomValue(resolvedThemeAtom);
  return { theme, resolvedTheme, setTheme };
}

/** Mirrors the resolved theme onto <html class="dark"> and the theme-color meta tag. */
export function useApplyTheme(): void {
  const resolvedTheme = useAtomValue(resolvedThemeAtom);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', resolvedTheme === 'dark' ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
  }, [resolvedTheme]);
}
