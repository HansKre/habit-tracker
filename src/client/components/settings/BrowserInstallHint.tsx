import { Smartphone } from 'lucide-react';

const HINT_CLASS =
  'flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground';

export function BrowserInstallHint() {
  return (
    <div className={HINT_CLASS} data-testid="browser-install-hint">
      <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        Du kannst Habit Tracker über das Browser-Menü („App installieren“ / „Zum Startbildschirm
        hinzufügen“) installieren.
      </span>
    </div>
  );
}
