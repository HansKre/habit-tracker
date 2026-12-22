import type { HabitDto } from '@shared/schemas';
import { CommentHabitTile } from './CommentHabitTile';
import { LargeCounterHabitTile } from './LargeCounterHabitTile';
import { SmallCounterHabitTile } from './SmallCounterHabitTile';
import type { DayEntryHandlers, FeedEntry } from './types';

type Props = DayEntryHandlers & {
  habit: HabitDto;
  date: string;
  todayKey: string;
  entry: FeedEntry | undefined;
};

export function HabitDayTile({ habit, date, todayKey, entry, ...handlers }: Props) {
  if (habit.habitType === 'small_counter') {
    return (
      <SmallCounterHabitTile
        habit={habit}
        date={date}
        todayKey={todayKey}
        entry={entry}
        onSetCounter={handlers.onSetCounter}
        onSaveCounterNote={handlers.onSaveCounterNote}
        onResetEntry={handlers.onResetEntry}
      />
    );
  }

  if (habit.habitType === 'large_counter') {
    return (
      <LargeCounterHabitTile
        habit={habit}
        date={date}
        todayKey={todayKey}
        entry={entry}
        onSetCounter={handlers.onSetCounter}
        onSaveCounterNote={handlers.onSaveCounterNote}
        onResetEntry={handlers.onResetEntry}
      />
    );
  }

  return (
    <CommentHabitTile
      habit={habit}
      date={date}
      entry={entry}
      onSetStatus={handlers.onSetStatus}
      onSaveNote={handlers.onSaveNote}
      onResetEntry={handlers.onResetEntry}
    />
  );
}
