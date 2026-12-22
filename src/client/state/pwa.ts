import { atom, getDefaultStore } from 'jotai';

export type InstallOutcome = 'accepted' | 'dismissed';

export type BeforeInstallPromptEvent = Event & {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: InstallOutcome; platform: string }>;
  prompt: () => Promise<void>;
};

export function isBeforeInstallPromptEvent(event: Event): event is BeforeInstallPromptEvent {
  return 'prompt' in event && typeof event.prompt === 'function' && 'userChoice' in event;
}

export function detectStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const standalone: unknown = Reflect.get(window.navigator, 'standalone');
  return window.matchMedia('(display-mode: standalone)').matches || standalone === true;
}

export const isOnlineAtom = atom<boolean>(
  typeof navigator !== 'undefined' ? navigator.onLine : true,
);
export const isInstalledAtom = atom<boolean>(detectStandalone());
export const installPromptAtom = atom<BeforeInstallPromptEvent | null>(null);
export const waitingWorkerAtom = atom<ServiceWorker | null>(null);
export const updateAvailableAtom = atom((get) => get(waitingWorkerAtom) !== null);

export const staleApiUrlsAtom = atom<ReadonlySet<string>>(new Set<string>());
export const isShowingStaleDataAtom = atom((get) => get(staleApiUrlsAtom).size > 0);

const defaultStore = getDefaultStore();

export function markApiUrlStale(url: string): void {
  const prev = defaultStore.get(staleApiUrlsAtom);
  if (prev.has(url)) {
    return;
  }
  const next = new Set(prev);
  next.add(url);
  defaultStore.set(staleApiUrlsAtom, next);
}

export function clearApiUrlStale(url: string): void {
  const prev = defaultStore.get(staleApiUrlsAtom);
  if (!prev.has(url)) {
    return;
  }
  const next = new Set(prev);
  next.delete(url);
  defaultStore.set(staleApiUrlsAtom, next);
}

export function clearAllStaleApiUrls(): void {
  const prev = defaultStore.get(staleApiUrlsAtom);
  if (prev.size === 0) {
    return;
  }
  defaultStore.set(staleApiUrlsAtom, new Set<string>());
}
