import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

type Props = {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  testId: string;
};

export function SectionCard({ title, actions, children, testId }: Props) {
  return (
    <Card className="space-y-3 p-4 sm:p-5" data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {actions}
      </div>
      {children}
    </Card>
  );
}
