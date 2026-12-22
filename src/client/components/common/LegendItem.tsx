import type { ReactNode } from 'react';

type Props = {
  marker: ReactNode;
  children: ReactNode;
  testId?: string;
};

export function LegendItem({ marker, children, testId = 'legend-item' }: Props) {
  return (
    <span className="inline-flex items-center gap-1.5" data-testid={testId}>
      {marker}
      {children}
    </span>
  );
}
