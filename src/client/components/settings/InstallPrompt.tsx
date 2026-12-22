import { Download, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = { onInstall: () => void };

export function InstallPrompt({ onInstall }: Props) {
  return (
    <div
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      data-testid="install-prompt"
    >
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <Smartphone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span>Installiere Habit Tracker direkt auf deinem Gerät.</span>
      </div>
      <Button type="button" onClick={onInstall} className="w-full sm:w-auto">
        <Download className="h-4 w-4" />
        App installieren
      </Button>
    </div>
  );
}
