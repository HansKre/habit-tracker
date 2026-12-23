import type { ReactNode } from 'react';
import { CalendarDays, ListChecks } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { HistoryTab } from '@/lib/history-search';

type Props = {
  value: HistoryTab;
  onChange: (tab: HistoryTab) => void;
  habitsContent: ReactNode;
  daysContent: ReactNode;
};

export function HistoryTabs({ value, onChange, habitsContent, daysContent }: Props) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next === 'days' ? 'days' : 'habits')}
      data-testid="history-tabs"
    >
      <TabsList>
        <TabsTrigger value="habits">
          <ListChecks className="h-4 w-4" aria-hidden="true" />
          Habits
        </TabsTrigger>
        <TabsTrigger value="days">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Tage
        </TabsTrigger>
      </TabsList>
      <TabsContent value="habits" className="mt-4">
        {habitsContent}
      </TabsContent>
      <TabsContent value="days" className="mt-4">
        {daysContent}
      </TabsContent>
    </Tabs>
  );
}
