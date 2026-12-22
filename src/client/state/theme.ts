import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import { THEME_STORAGE_KEY } from '@shared/pwa';

export const THEME_MODES = ['light', 'dark', 'system'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export type ResolvedTheme = 'light' | 'dark';

export function isThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.some((mode) => mode === value);
}

/** Stores the raw mode string (not JSON) so public/theme-init.js can read it before paint. */
const rawThemeStorage = {
  getItem: (key: string, initialValue: ThemeMode): ThemeMode => {
    try {
      const value = localStorage.getItem(key);
      return isThemeMode(value) ? value : initialValue;
    } catch {
      return initialValue;
    }
  },
  setItem: (key: string, value: ThemeMode): void => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage access errors
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  },
};

export const themeModeAtom = atomWithStorage<ThemeMode>(
  THEME_STORAGE_KEY,
  'system',
  rawThemeStorage,
  {
    getOnInit: true,
  },
);

const DARK_QUERY = '(prefers-color-scheme: dark)';

function readSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') {
    return 'light';
  }
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

export const systemThemeAtom = atom<ResolvedTheme>(readSystemTheme());
systemThemeAtom.onMount = (setSystemTheme) => {
  const media = window.matchMedia(DARK_QUERY);
  const onChange = () => setSystemTheme(media.matches ? 'dark' : 'light');
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

export const resolvedThemeAtom = atom<ResolvedTheme>((get) => {
  const mode = get(themeModeAtom);
  return mode === 'system' ? get(systemThemeAtom) : mode;
});
