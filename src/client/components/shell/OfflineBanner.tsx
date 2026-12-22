import { WifiOff } from 'lucide-react';
import { usePwa } from '@/lib/pwa';

export function OfflineBanner() {
  const { isOnline } = usePwa();

  if (isOnline) {
    return null;
  }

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
