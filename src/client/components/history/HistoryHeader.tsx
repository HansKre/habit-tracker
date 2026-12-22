import type { ReactNode } from 'react';

type Props = {
  actions: ReactNode;
};

export function HistoryHeader({ actions }: Props) {
  return (
    <section
      className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      data-testid="history-header"
    >
      <div>
        <p className="text-sm font-medium text-primary">Tagesbasierte Jahresübersicht</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Jahreskalender & Statistik
        </h1>
      </div>
      {actions}
    </section>
  );
}
