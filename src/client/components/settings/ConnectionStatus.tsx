import { Wifi, WifiOff } from 'lucide-react';

type Props = {
  isOnline: boolean;
};

export function ConnectionStatus({ isOnline }: Props) {
  return (
    <div
      className="flex items-start gap-2.5 text-xs text-muted-foreground"
      data-testid="connection-status"
    >
      {isOnline ? (
        <Wifi className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
      ) : (
        <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
      )}
      <span>
        <strong className="font-medium text-foreground">{isOnline ? 'Online' : 'Offline'}</strong> ·
        Offline-Lesemodus aktiv: Zuletzt geladene Habits und Statistiken bleiben offline verfügbar
        und werden beim Abmelden automatisch gelöscht.
      </span>
    </div>
  );
}
