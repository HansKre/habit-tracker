import { Flame, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';

const FEATURES: ReadonlyArray<{ icon: LucideIcon; iconClassName: string; text: string }> = [
  {
    icon: Sparkles,
    iconClassName: 'text-primary',
    text: 'Schneller Tages-Check-in ohne Ablenkung',
  },
  {
    icon: Flame,
    iconClassName: 'text-amber-500',
    text: '30-Tage-Verlauf, Streaks und Erfolgsquote',
  },
  {
    icon: ShieldCheck,
    iconClassName: 'text-emerald-500',
    text: 'Sicherer Zugang ausschließlich über dein Google-Konto',
  },
];

export function LoginFeatureList() {
  return (
    <div
      className="space-y-3 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground"
      data-testid="login-feature-list"
    >
      {FEATURES.map(({ icon: Icon, iconClassName, text }) => (
        <div key={text} className="flex items-center gap-2.5">
          <Icon className={`h-4 w-4 shrink-0 ${iconClassName}`} aria-hidden="true" />
          <span>{text}</span>
        </div>
      ))}
    </div>
  );
}
