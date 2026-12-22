import { Share } from 'lucide-react';

const HINT_CLASS =
  'flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground';

export function IosInstallHint() {
  return (
    <div className={HINT_CLASS} data-testid="ios-install-hint">
      <Share className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        Tippe in Safari auf <strong className="text-foreground">„Teilen“</strong> und wähle{' '}
        <strong className="text-foreground">„Zum Home-Bildschirm“</strong>, um Habit Tracker wie
        eine native App zu nutzen.
      </span>
    </div>
  );
}
