import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  onApplyUpdate: () => void;
};

export function UpdateAvailableNotice({ onApplyUpdate }: Props) {
  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
      data-testid="update-available-notice"
    >
      <div className="text-sm">
        <p className="font-medium text-foreground">Neue App-Version verfügbar</p>
        <p className="text-xs text-muted-foreground">
          Aktualisiere jetzt, um die neueste Version zu laden.
        </p>
      </div>
      <Button size="sm" onClick={onApplyUpdate} className="w-full sm:w-auto">
        <RefreshCw className="h-4 w-4" />
        Update jetzt installieren
      </Button>
    </div>
  );
}
