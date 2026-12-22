import type { ReactNode } from 'react';

type Props = {
  title: string;
  children: ReactNode;
};

export function PrivacySection({ title, children }: Props) {
  return (
    <section className="space-y-2" data-testid="privacy-section">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}
