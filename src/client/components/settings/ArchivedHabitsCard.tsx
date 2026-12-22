import { useState } from 'react';
import type { HabitDto } from '@shared/schemas';
import { useDeleteHabit, useHabitsList, useUpdateHabit } from '@/lib/queries';
import { DeleteHabitDialog } from './DeleteHabitDialog';
import { SettingsCard } from './SettingsCard';
import { ArchivedHabitsList } from './ArchivedHabitsList';

export function ArchivedHabitsCard() {
  const archivedQuery = useHabitsList(true);
  const updateHabit = useUpdateHabit();
  const deleteHabit = useDeleteHabit();
  const [habitToDelete, setHabitToDelete] = useState<HabitDto | null>(null);

  function confirmPermanentDelete() {
    if (!habitToDelete) {
      return;
    }
    deleteHabit.mutate({ id: habitToDelete.id }, { onSettled: () => setHabitToDelete(null) });
  }

  return (
    <SettingsCard
      testId="archived-habits-card"
      title="Archivierte Habits"
      description="Archivierte Habits behalten ihre Historie und können jederzeit wiederhergestellt werden."
    >
      <ArchivedHabitsList
        isLoading={archivedQuery.isLoading}
        habits={archivedQuery.data?.habits ?? []}
        restoreDisabled={updateHabit.isPending}
        deleteDisabled={deleteHabit.isPending}
        onRestore={(habit) => updateHabit.mutate({ id: habit.id, data: { archived: false } })}
        onDelete={setHabitToDelete}
      />
      <DeleteHabitDialog
        habit={habitToDelete}
        pending={deleteHabit.isPending}
        onCancel={() => setHabitToDelete(null)}
        onConfirm={confirmPermanentDelete}
      />
    </SettingsCard>
  );
}
