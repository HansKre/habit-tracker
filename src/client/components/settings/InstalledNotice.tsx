import { CheckCircle2 } from 'lucide-react';

export function InstalledNotice() {
  return (
    <div
      className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
      data-testid="installed-notice"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Habit Tracker ist als App installiert.</span>
    </div>
  );
}
