import { atom } from 'jotai';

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
