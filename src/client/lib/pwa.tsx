import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { API_CACHE_NAME, type SwMessage } from '@shared/pwa';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

interface PwaContextValue {
  isOnline: boolean;
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIosSafari: boolean;
  updateAvailable: boolean;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  applyUpdate: () => void;
}

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;

const PwaContext = createContext<PwaContextValue | null>(null);

function detectStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  );
}

function detectIosSafari(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1);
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

export function PwaProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);
  const wasOfflineRef = useRef(!isOnline);

  const applyUpdate = useCallback(() => {
    const waiting = waitingWorkerRef.current;
    if (!waiting) {
      return;
    }
    toast.dismiss('pwa-update');
    postSwMessage(waiting, { type: 'SKIP_WAITING' });
  }, []);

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
  }, [qc]);

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const syncStandalone = () => {
      if (detectStandalone()) {
        setIsInstalled(true);
      }
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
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
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    let registrationRef: ServiceWorkerRegistration | null = null;
    let lastUpdateCheck = Date.now();

    const notifyUpdate = (waitingWorker: ServiceWorker) => {
      if (cancelled) {
        return;
      }
      waitingWorkerRef.current = waitingWorker;
      setUpdateAvailable(true);
      toast('Neue Version verfügbar', {
        id: 'pwa-update',
        description: 'Aktualisiere Habit Tracker, um die neueste Version zu laden.',
        duration: Infinity,
        action: {
          label: 'Aktualisieren',
          onClick: () => applyUpdate(),
        },
      });
    };

    const handleControllerChange = () => {
      if (reloadingRef.current) {
        return;
      }
      reloadingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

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
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [applyUpdate]);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!installPrompt) {
      return 'unavailable';
    }
    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstallPrompt(null);
      }
      return outcome;
    } catch {
      return 'unavailable';
    }
  }, [installPrompt]);

  const isIosSafari = useMemo(() => detectIosSafari() && !isInstalled, [isInstalled]);

  const value = useMemo<PwaContextValue>(
    () => ({
      isOnline,
      isInstalled,
      canPromptInstall: installPrompt !== null && !isInstalled,
      isIosSafari,
      updateAvailable,
      promptInstall,
      applyUpdate,
    }),
    [isOnline, isInstalled, installPrompt, isIosSafari, updateAvailable, promptInstall, applyUpdate],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa muss innerhalb von PwaProvider verwendet werden.');
  }
  return ctx;
}
