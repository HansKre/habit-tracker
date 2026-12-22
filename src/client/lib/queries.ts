import {
  QueryClient,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import {
  MIN_TRACKING_DATE,
  type CreateHabitInput,
  type DaysFeedResponseDto,
  type EntryStatus,
  type UpdateHabitInput,
  type UserDto,
  type YearCalendarResponseDto,
} from '@shared/schemas';
import { formatGermanNumber } from './habit-meta';
import { apiClient, ApiError, assertOnlineForMutation, readApi } from './api';
import { isTypeChangeConversionError } from './habit-type-change';
import { clearPwaUserCaches } from './pwa';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'always',
      retry: (failureCount, error) => {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          return false;
        }
        if (
          error instanceof ApiError &&
          (error.status === 401 ||
            error.status === 403 ||
            error.status === 404 ||
            error.status === 503)
        ) {
          return false;
        }
        return failureCount < 1;
      },
      staleTime: 30_000,
    },
    mutations: {
      networkMode: 'always',
    },
  },
});

export const queryKeys = {
  me: ['auth', 'me'] as const,
  daysFeed: (startDate: string, limit = 14) => ['habits', 'days', startDate, limit] as const,
  habits: (archived: boolean) => ['habits', 'list', { archived }] as const,
  calendar: (year: number) => ['habits', 'calendar', year] as const,
};

export async function fetchCurrentUser(): Promise<UserDto | null> {
  if (await completePendingLogout()) {
    return null;
  }
  const res = await apiClient.api.auth.me.$get();
  if (res.status === 401) {
    return null;
  }
  const data = await readApi(res);
  return data.user;
}

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });
}

export function useDaysFeed(startDate: string, limit = 14) {
  return useInfiniteQuery({
    queryKey: queryKeys.daysFeed(startDate, limit),
    initialPageParam: startDate,
    queryFn: async ({ pageParam }) => {
      const res = await apiClient.api.habits.days.$get({
        query: {
          cursor: pageParam,
          limit: String(limit),
          minDate: MIN_TRACKING_DATE,
        },
      });
      return readApi(res);
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useHabitsList(archived = false) {
  return useQuery({
    queryKey: queryKeys.habits(archived),
    queryFn: async () => {
      const res = await apiClient.api.habits.$get({
        query: { archived: archived ? 'true' : 'false' },
      });
      return readApi(res);
    },
  });
}

function calendarQueryOptions(year: number) {
  return queryOptions({
    queryKey: queryKeys.calendar(year),
    queryFn: async () => readApi(apiClient.api.habits.calendar.$get({ query: { year: String(year) } })),
  });
}

export function useYearCalendar(year: number) {
  return useQuery(calendarQueryOptions(year));
}

type CalendarData = YearCalendarResponseDto;

type MergedCalendar = {
  habits: CalendarData['habits'];
  entriesByDate: CalendarData['entriesByDate'];
  isComplete: boolean;
};

function mergeCalendars(results: ReadonlyArray<{ data?: CalendarData }>): MergedCalendar {
  const habitsById = new Map<string, CalendarData['habits'][number]>();
  const entriesByDate: CalendarData['entriesByDate'] = {};
  let isComplete = true;
  for (const result of results) {
    if (!result.data) {
      isComplete = false;
      continue;
    }
    for (const habit of result.data.habits) {
      habitsById.set(habit.id, habit);
    }
    Object.assign(entriesByDate, result.data.entriesByDate);
  }
  return { habits: [...habitsById.values()], entriesByDate, isComplete };
}

/** Calendar data of several years merged, e.g. for streaks that cross New Year. */
export function useMergedCalendars(years: readonly number[]): MergedCalendar {
  return useQueries({
    queries: years.map((year) => calendarQueryOptions(year)),
    combine: mergeCalendars,
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateHabitInput) => {
      assertOnlineForMutation();
      const res = await apiClient.api.habits.$post({
        json: input,
      });
      return readApi(res);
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
      assertOnlineForMutation();
      const res = await apiClient.api.habits[':id'].$patch({
        param: { id },
        json: data,
      });
      return readApi(res);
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
      if (isTypeChangeConversionError(err)) {
        return; // Handled by the confirmation dialog in HabitFormDialog.
      }
      toast.error(err instanceof Error ? err.message : 'Habit konnte nicht aktualisiert werden.');
    },
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      assertOnlineForMutation();
      const res = await apiClient.api.habits[':id'].$delete({
        param: { id },
      });
      return readApi(res);
    },
    onSuccess: async () => {
      toast.success('Habit endgültig gelöscht.');
      await qc.invalidateQueries({ queryKey: ['habits'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Habit konnte nicht entfernt werden.');
    },
  });
}

export function useUpsertHabitEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['habit-entry'],
    mutationFn: async ({
      habitId,
      date,
      status,
      count,
      note,
    }: {
      habitId: string;
      date: string;
      status: EntryStatus;
      count?: number | null;
      note?: string | null;
      feedback?: 'status' | 'note' | 'counter';
    }) => {
      assertOnlineForMutation();
      const jsonBody: {
        date: string;
        status: EntryStatus;
        count?: number | null;
        note?: string | null;
      } = {
        date,
        status,
      };
      if (count !== undefined) {
        jsonBody.count = count;
      }
      if (note !== undefined) {
        jsonBody.note = note;
      }
      const res = await apiClient.api.habits[':id'].entries.$post({
        param: { id: habitId },
        json: jsonBody,
      });
      return readApi(res);
    },
    onMutate: async (variables) => {
      await qc.cancelQueries({ queryKey: ['habits', 'days'] });
      const previousFeeds = qc.getQueriesData<InfiniteData<DaysFeedResponseDto>>({
        queryKey: ['habits', 'days'],
      });
      const now = Date.now();

      qc.setQueriesData<InfiniteData<DaysFeedResponseDto>>(
        { queryKey: ['habits', 'days'] },
        (old) => {
          if (!old) {
            return old;
          }
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              days: page.days.map((day) => {
                if (day.date !== variables.date) {
                  return day;
                }
                const prevEntry = day.entries[variables.habitId];
                const nextNote =
                  variables.note !== undefined ? variables.note : (prevEntry?.note ?? null);
                const nextCount =
                  variables.count !== undefined ? variables.count : (prevEntry?.count ?? null);
                return {
                  ...day,
                  entries: {
                    ...day.entries,
                    [variables.habitId]: {
                      id: prevEntry?.id ?? `optimistic-${variables.habitId}-${variables.date}`,
                      habitId: variables.habitId,
                      date: variables.date,
                      status: variables.status,
                      count: nextCount,
                      note: nextNote,
                      createdAt: prevEntry?.createdAt ?? now,
                      updatedAt: now,
                    },
                  },
                };
              }),
            })),
          };
        },
      );

      return { previousFeeds };
    },
    onError: (err, _variables, context) => {
      if (context?.previousFeeds) {
        for (const [key, data] of context.previousFeeds) {
          qc.setQueryData(key, data);
        }
      }
      toast.error(err instanceof Error ? err.message : 'Status konnte nicht gespeichert werden.');
    },
    onSuccess: (data, variables) => {
      if (variables.feedback === 'note') {
        toast.success('Kommentar gespeichert.');
        return;
      }
      if (variables.feedback === 'counter') {
        if (data.entry.status === 'success') {
          toast.success('Als Erfolg (0) gespeichert.');
        } else {
          toast(`Zähler gespeichert (${formatGermanNumber(data.entry.count ?? 0)}).`);
        }
        return;
      }
      if (data.entry.status === 'success') {
        toast.success('Als erledigt gespeichert.');
      } else if (data.entry.status === 'super_fail') {
        toast.error('Als Super-Fail markiert.');
      } else {
        toast('Als nicht erfolgreich gespeichert.');
      }
    },
    onSettled: async () => {
      const invalidations: Array<Promise<void>> = [
        qc.invalidateQueries({ queryKey: ['habits', 'calendar'] }),
      ];
      if (qc.isMutating({ mutationKey: ['habit-entry'] }) <= 1) {
        invalidations.push(qc.invalidateQueries({ queryKey: ['habits', 'days'] }));
      }
      await Promise.all(invalidations);
    },
  });
}

export function useDeleteHabitEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['habit-entry'],
    mutationFn: async ({ habitId, date }: { habitId: string; date: string }) => {
      assertOnlineForMutation();
      const res = await apiClient.api.habits[':id'].entries.$delete({
        param: { id: habitId },
        query: { date },
      });
      return readApi(res);
    },
    onMutate: async (variables) => {
      await qc.cancelQueries({ queryKey: ['habits', 'days'] });
      const previousFeeds = qc.getQueriesData<InfiniteData<DaysFeedResponseDto>>({
        queryKey: ['habits', 'days'],
      });

      qc.setQueriesData<InfiniteData<DaysFeedResponseDto>>(
        { queryKey: ['habits', 'days'] },
        (old) => {
          if (!old) {
            return old;
          }
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              days: page.days.map((day) => {
                if (day.date !== variables.date) {
                  return day;
                }
                const nextEntries = { ...day.entries };
                delete nextEntries[variables.habitId];
                return {
                  ...day,
                  entries: nextEntries,
                };
              }),
            })),
          };
        },
      );

      return { previousFeeds };
    },
    onError: (err, _variables, context) => {
      if (context?.previousFeeds) {
        for (const [key, data] of context.previousFeeds) {
          qc.setQueryData(key, data);
        }
      }
      toast.error(err instanceof Error ? err.message : 'Eintrag konnte nicht zurückgesetzt werden.');
    },
    onSuccess: () => {
      toast('Eintrag zurückgesetzt.');
    },
    onSettled: async () => {
      const invalidations: Array<Promise<void>> = [
        qc.invalidateQueries({ queryKey: ['habits', 'calendar'] }),
      ];
      if (qc.isMutating({ mutationKey: ['habit-entry'] }) <= 1) {
        invalidations.push(qc.invalidateQueries({ queryKey: ['habits', 'days'] }));
      }
      await Promise.all(invalidations);
    },
  });
}

const PENDING_LOGOUT_KEY = 'habit-tracker-pending-logout';

function setPendingLogout(pending: boolean): void {
  try {
    if (pending) {
      localStorage.setItem(PENDING_LOGOUT_KEY, '1');
    } else {
      localStorage.removeItem(PENDING_LOGOUT_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

function hasPendingLogout(): boolean {
  try {
    return localStorage.getItem(PENDING_LOGOUT_KEY) === '1';
  } catch {
    return false;
  }
}

async function postLogout(): Promise<void> {
  await readApi(apiClient.api.auth.logout.$post());
  setPendingLogout(false);
}

/** Finishes a logout that was started offline before the session is trusted again. */
async function completePendingLogout(): Promise<boolean> {
  if (!hasPendingLogout()) {
    return false;
  }
  try {
    await postLogout();
  } catch {
    // Still offline: stay logged out locally and retry on the next check.
  }
  return true;
}

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async () => {
      // Always wipe local data, even offline; the server session is ended later if needed.
      setPendingLogout(true);
      await postLogout();
    },
    onSettled: async () => {
      qc.clear();
      await clearPwaUserCaches();
      await navigate({ to: '/login' });
    },
  });
}
