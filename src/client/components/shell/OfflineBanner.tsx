import { useQueryClient } from '@tanstack/react-query';
import { Clock, RefreshCw, WifiOff } from 'lucide-react';
import { usePwa } from '@/lib/pwa';
import { clearAllStaleApiUrls } from '@/state/pwa';

export function OfflineBanner() {
  const { isOnline, isShowingStaleData } = usePwa();
  const qc = useQueryClient();

  if (!isOnline) {
    return (
      <div
        role="status"
        data-testid="offline-banner"
        aria-live="polite"
        className="border-b border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-2 text-xs font-medium sm:px-6 sm:text-sm">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Offline-Modus – Gespeicherte Daten werden angezeigt. Änderungen sind erst wieder mit
            Internetverbindung möglich.
          </span>
        </div>
      </div>
    );
  }

  if (isShowingStaleData) {
    return (
      <div
        role="status"
        data-testid="stale-data-banner"
        aria-live="polite"
        className="border-b border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-2 text-xs font-medium sm:px-6 sm:text-sm">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Langsame Verbindung – Gespeicherte Daten werden angezeigt und im Hintergrund
            aktualisiert.
          </span>
          <button
            type="button"
            onClick={() => {
              clearAllStaleApiUrls();
              void qc.invalidateQueries({ refetchType: 'active' });
            }}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium transition-colors hover:bg-amber-500/20"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Aktualisieren
          </button>
        </div>
      </div>
    );
  }

  return null;
}
