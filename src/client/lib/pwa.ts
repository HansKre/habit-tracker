import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { toast } from 'sonner';
import { API_CACHE_NAME, isSwClientMessage, type SwMessage } from '@shared/pwa';
import {
  clearAllStaleApiUrls,
  clearApiUrlStale,
  detectStandalone,
  installPromptAtom,
  isBeforeInstallPromptEvent,
  isInstalledAtom,
  isOnlineAtom,
  isShowingStaleDataAtom,
  updateAvailableAtom,
  waitingWorkerAtom,
  type InstallOutcome,
} from '@/state/pwa';
import { getQueryKeyForApiUrl, queryKeys } from './query-keys';

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const UPDATE_TOAST_ID = 'pwa-update';

function detectIosSafari(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIos && isSafari;
}

function postSwMessage(worker: ServiceWorker | null | undefined, message: SwMessage): void {
  try {
    worker?.postMessage(message);
  } catch {
    // Ignore postMessage failures
  }
}

export async function clearPwaUserCaches(): Promise<void> {
  clearAllStaleApiUrls();
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      postSwMessage(navigator.serviceWorker.controller, { type: 'CLEAR_USER_CACHE' });
    }
    if (typeof window !== 'undefined' && 'caches' in window) {
      await window.caches.delete(API_CACHE_NAME);
    }
  } catch {
    // Ignore cache cleanup errors
  }
}

export type PwaState = {
  isOnline: boolean;
  isShowingStaleData: boolean;
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIosSafari: boolean;
  updateAvailable: boolean;
  promptInstall: () => Promise<InstallOutcome | 'unavailable'>;
  applyUpdate: () => void;
};

function useApplyUpdate(): () => void {
  const waitingWorker = useAtomValue(waitingWorkerAtom);
  return useCallback(() => {
    if (!waitingWorker) {
      return;
    }
    toast.dismiss(UPDATE_TOAST_ID);
    postSwMessage(waitingWorker, { type: 'SKIP_WAITING' });
  }, [waitingWorker]);
}

export function usePwa(): PwaState {
  const isOnline = useAtomValue(isOnlineAtom);
  const isShowingStaleData = useAtomValue(isShowingStaleDataAtom);
  const isInstalled = useAtomValue(isInstalledAtom);
  const updateAvailable = useAtomValue(updateAvailableAtom);
  const [installPrompt, setInstallPrompt] = useAtom(installPromptAtom);
  const applyUpdate = useApplyUpdate();

  const promptInstall = useCallback(async () => {
    if (!installPrompt) {
      return 'unavailable' as const;
    }
    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstallPrompt(null);
      }
      return outcome;
    } catch {
      return 'unavailable' as const;
    }
  }, [installPrompt, setInstallPrompt]);

  return {
    isOnline,
    isShowingStaleData,
    isInstalled,
    canPromptInstall: installPrompt !== null && !isInstalled,
    isIosSafari: detectIosSafari() && !isInstalled,
    updateAvailable,
    promptInstall,
    applyUpdate,
  };
}

/** Tracks connectivity and refetches everything when coming back online. */
export function useOnlineStatusEffect(): void {
  const qc = useQueryClient();
  const setIsOnline = useSetAtom(isOnlineAtom);
  const wasOfflineRef = useRef(typeof navigator !== 'undefined' && !navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        void qc.invalidateQueries();
        toast.info('Wieder online – Daten werden aktualisiert.');
      }
    };
    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [qc, setIsOnline]);
}

export function useInstallPromptEffect(): void {
  const setIsInstalled = useSetAtom(isInstalledAtom);
  const setInstallPrompt = useSetAtom(installPromptAtom);

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const syncStandalone = () => {
      if (detectStandalone()) {
        setIsInstalled(true);
      }
    };
    const handleBeforeInstallPrompt = (event: Event) => {
      if (!isBeforeInstallPromptEvent(event)) {
        return;
      }
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      toast.success('Habit Tracker wurde installiert.');
    };

    media.addEventListener('change', syncStandalone);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      media.removeEventListener('change', syncStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [setIsInstalled, setInstallPrompt]);
}

/** Registers the service worker, handles background update messages, and reloads on takeover. */
export function useServiceWorkerEffect(): void {
  const qc = useQueryClient();
  const setWaitingWorker = useSetAtom(waitingWorkerAtom);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    let reloading = false;
    let registrationRef: ServiceWorkerRegistration | null = null;
    let lastUpdateCheck = Date.now();

    const notifyUpdate = (waitingWorker: ServiceWorker) => {
      if (cancelled) {
        return;
      }
      setWaitingWorker(waitingWorker);
      toast('Neue Version verfügbar', {
        id: UPDATE_TOAST_ID,
        description: 'Aktualisiere Habit Tracker, um die neueste Version zu laden.',
        duration: Infinity,
        action: {
          label: 'Aktualisieren',
          onClick: () => {
            toast.dismiss(UPDATE_TOAST_ID);
            postSwMessage(waitingWorker, { type: 'SKIP_WAITING' });
          },
        },
      });
    };

    const handleControllerChange = () => {
      if (reloading) {
        return;
      }
      reloading = true;
      window.location.reload();
    };

    const handleSwMessage = (event: MessageEvent) => {
      if (!isSwClientMessage(event.data)) {
        return;
      }
      if (event.data.type === 'API_CACHE_UPDATED') {
        clearApiUrlStale(event.data.url);
        const queryKey = getQueryKeyForApiUrl(event.data.url);
        if (queryKey) {
          void qc.invalidateQueries({ queryKey });
        }
        return;
      }
      if (event.data.type === 'AUTH_INVALIDATED') {
        clearAllStaleApiUrls();
        qc.setQueryData(queryKeys.me, null);
        qc.removeQueries({ queryKey: queryKeys.all });
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    navigator.serviceWorker.addEventListener('message', handleSwMessage);

    void navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        if (cancelled) {
          return;
        }
        registrationRef = registration;
        if (registration.waiting) {
          notifyUpdate(registration.waiting);
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) {
            return;
          }
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyUpdate(registration.waiting ?? installing);
            }
          });
        });
      })
      .catch(() => {
        // Ignore service worker registration errors
      });

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || !registrationRef) {
        return;
      }
      const now = Date.now();
      if (now - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) {
        return;
      }
      lastUpdateCheck = now;
      void registrationRef.update().catch(() => undefined);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [qc, setWaitingWorker]);
}
