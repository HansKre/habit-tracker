import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import type {
  CreateHabitInput,
  EntryStatus,
  HabitDto,
  HabitHistoryDto,
  HabitTodayDto,
  TrackedDatesResponseDto,
  UpdateHabitInput,
  UserDto,
  YearCalendarResponseDto,
} from '@shared/schemas';
import { formatLocalDateKey } from '@shared/stats';
import { apiClient, ApiError, parseApiResponse } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403 || error.status === 404)) {
          return false;
        }
        return failureCount < 1;
      },
      staleTime: 30_000,
    },
  },
});

export const queryKeys = {
  me: ['auth', 'me'] as const,
  today: (date: string) => ['habits', 'today', date] as const,
  habits: (archived: boolean) => ['habits', 'list', { archived }] as const,
  history: (habitId: string, date: string, days = 30) =>
    ['habits', 'history', habitId, date, days] as const,
  trackedDates: (from: string, to: string) => ['habits', 'tracked-dates', from, to] as const,
  calendar: (year: number) => ['habits', 'calendar', year] as const,
};

export async function fetchCurrentUser(): Promise<UserDto | null> {
  const res = await apiClient.api.auth.me.$get();
  if (res.status === 401) {
    return null;
  }
  const data = await parseApiResponse<{ user: UserDto }>(res);
  return data.user;
}

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });
}

export function useTodayHabits(date: string = formatLocalDateKey()) {
  return useQuery({
    queryKey: queryKeys.today(date),
    queryFn: async () => {
      const res = await apiClient.api.habits.today.$get({
        query: { date },
      });
      return parseApiResponse<{ date: string; habits: HabitTodayDto[] }>(res);
    },
  });
}

export function useHabitsList(archived = false) {
  return useQuery({
    queryKey: queryKeys.habits(archived),
    queryFn: async () => {
      const res = await apiClient.api.habits.$get({
        query: { archived: archived ? 'true' : 'false' },
      });
      return parseApiResponse<{ habits: HabitDto[] }>(res);
    },
  });
}

export function useHabitHistory(habitId: string, date: string = formatLocalDateKey(), days = 30) {
  return useQuery({
    queryKey: queryKeys.history(habitId, date, days),
    queryFn: async () => {
      const res = await apiClient.api.habits[':id'].entries.$get({
        param: { id: habitId },
        query: { date, days: String(days) },
      });
      return parseApiResponse<HabitHistoryDto>(res);
    },
  });
}

export function useTrackedDates(from: string, to: string) {
  return useQuery({
    queryKey: queryKeys.trackedDates(from, to),
    queryFn: async () => {
      const res = await apiClient.api.habits['tracked-dates'].$get({
        query: { from, to },
      });
      return parseApiResponse<TrackedDatesResponseDto>(res);
    },
  });
}

export function useYearCalendar(year: number) {
  return useQuery({
    queryKey: queryKeys.calendar(year),
    queryFn: async () => {
      const res = await apiClient.api.habits.calendar.$get({
        query: { year: String(year) },
      });
      return parseApiResponse<YearCalendarResponseDto>(res);
    },
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateHabitInput) => {
      const res = await apiClient.api.habits.$post({
        json: input,
      });
      return parseApiResponse<{ habit: HabitDto }>(res);
    },
    onSuccess: async () => {
      toast.success('Habit erfolgreich erstellt.');
      await qc.invalidateQueries({ queryKey: ['habits'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Habit konnte nicht erstellt werden.');
    },
  });
}

export function useUpdateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateHabitInput }) => {
      const res = await apiClient.api.habits[':id'].$patch({
        param: { id },
        json: data,
      });
      return parseApiResponse<{ habit: HabitDto }>(res);
    },
    onSuccess: async (_res, variables) => {
      if (variables.data.archived === false) {
        toast.success('Habit wiederhergestellt.');
      } else if (variables.data.archived === true) {
        toast.success('Habit archiviert.');
      } else {
        toast.success('Änderungen gespeichert.');
      }
      await qc.invalidateQueries({ queryKey: ['habits'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Habit konnte nicht aktualisiert werden.');
    },
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, permanent = false }: { id: string; permanent?: boolean }) => {
      const res = await apiClient.api.habits[':id'].$delete({
        param: { id },
        query: permanent ? { permanent: 'true' } : {},
      });
      return parseApiResponse<{ ok: boolean; permanent: boolean }>(res);
    },
    onSuccess: async (data) => {
      toast.success(data.permanent ? 'Habit endgültig gelöscht.' : 'Habit archiviert.');
      await qc.invalidateQueries({ queryKey: ['habits'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Habit konnte nicht entfernt werden.');
    },
  });
}

export function useUpsertHabitEntry(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      habitId,
      status,
      note,
    }: {
      habitId: string;
      status: EntryStatus;
      note?: string | null;
      feedback?: 'status' | 'note';
    }) => {
      const jsonBody: { date: string; status: EntryStatus; note?: string | null } = {
        date,
        status,
      };
      if (note !== undefined) {
        jsonBody.note = note;
      }
      const res = await apiClient.api.habits[':id'].entries.$post({
        param: { id: habitId },
        json: jsonBody,
      });
      return parseApiResponse<{ entry: NonNullable<HabitTodayDto['todayEntry']> }>(res);
    },
    onMutate: async (variables) => {
      const key = queryKeys.today(date);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<{ date: string; habits: HabitTodayDto[] }>(key);

      if (previous) {
        const now = Date.now();
        const optimisticHabits: HabitTodayDto[] = previous.habits.map((habit) => {
          if (habit.id !== variables.habitId) {
            return habit;
          }
          const prevStatus = habit.todayEntry?.status ?? null;
          let nextStreak = habit.currentStreak;
          if (variables.status === 'success' && prevStatus !== 'success') {
            nextStreak = habit.currentStreak + 1;
          } else if (variables.status === 'missed') {
            nextStreak = 0;
          }
          const nextNote =
            variables.note !== undefined ? variables.note : (habit.todayEntry?.note ?? null);
          return {
            ...habit,
            currentStreak: nextStreak,
            todayEntry: {
              id: habit.todayEntry?.id ?? `optimistic-${habit.id}`,
              habitId: habit.id,
              date,
              status: variables.status,
              note: nextNote,
              createdAt: habit.todayEntry?.createdAt ?? now,
              updatedAt: now,
            },
          };
        });

        qc.setQueryData(key, {
          ...previous,
          habits: optimisticHabits,
        });
      }

      return { previous };
    },
    onError: (err, _variables, context) => {
      if (context?.previous) {
        qc.setQueryData(queryKeys.today(date), context.previous);
      }
      toast.error(err instanceof Error ? err.message : 'Status konnte nicht gespeichert werden.');
    },
    onSuccess: (data, variables) => {
      if (variables.feedback === 'note') {
        toast.success('Kommentar gespeichert.');
        return;
      }
      if (data.entry.status === 'success') {
        toast.success('Als erledigt gespeichert.');
      } else {
        toast('Als nicht erfolgreich gespeichert.');
      }
    },
    onSettled: async (_data, _error, variables) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.today(date) }),
        qc.invalidateQueries({ queryKey: ['habits', 'tracked-dates'] }),
        qc.invalidateQueries({ queryKey: ['habits', 'calendar'] }),
        qc.invalidateQueries({ queryKey: ['habits', 'history', variables.habitId] }),
      ]);
    },
  });
}

export function useDeleteHabitEntry(date: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ habitId }: { habitId: string }) => {
      const res = await apiClient.api.habits[':id'].entries.$delete({
        param: { id: habitId },
        query: { date },
      });
      return parseApiResponse<{ ok: boolean }>(res);
    },
    onMutate: async (variables) => {
      const key = queryKeys.today(date);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<{ date: string; habits: HabitTodayDto[] }>(key);

      if (previous) {
        const optimisticHabits: HabitTodayDto[] = previous.habits.map((habit) => {
          if (habit.id !== variables.habitId) {
            return habit;
          }
          const prevStatus = habit.todayEntry?.status ?? null;
          const nextStreak =
            prevStatus === 'success' && habit.currentStreak > 0
              ? habit.currentStreak - 1
              : habit.currentStreak;
          return {
            ...habit,
            currentStreak: nextStreak,
            todayEntry: null,
          };
        });

        qc.setQueryData(key, {
          ...previous,
          habits: optimisticHabits,
        });
      }

      return { previous };
    },
    onError: (err, _variables, context) => {
      if (context?.previous) {
        qc.setQueryData(queryKeys.today(date), context.previous);
      }
      toast.error(err instanceof Error ? err.message : 'Eintrag konnte nicht zurückgesetzt werden.');
    },
    onSuccess: () => {
      toast('Eintrag für diesen Tag zurückgesetzt.');
    },
    onSettled: async (_data, _error, variables) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.today(date) }),
        qc.invalidateQueries({ queryKey: ['habits', 'tracked-dates'] }),
        qc.invalidateQueries({ queryKey: ['habits', 'calendar'] }),
        qc.invalidateQueries({ queryKey: ['habits', 'history', variables.habitId] }),
      ]);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.api.auth.logout.$post();
      return parseApiResponse<{ ok: boolean }>(res);
    },
    onSuccess: async () => {
      qc.clear();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Abmeldung fehlgeschlagen.');
    },
  });
}
