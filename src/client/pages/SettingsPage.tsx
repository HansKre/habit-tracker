import { useNavigate } from '@tanstack/react-router';
import { ArchiveRestore, LogOut, Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import type { UserDto } from '@shared/schemas';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { useDeleteHabit, useHabitsList, useLogout, useUpdateHabit } from '@/lib/queries';
import { useTheme, type ThemeMode } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function SettingsPage({ user }: { user: UserDto }) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const logout = useLogout();
  const archivedQuery = useHabitsList(true);
  const updateHabit = useUpdateHabit();
  const deleteHabit = useDeleteHabit();

  const archivedHabits = archivedQuery.data?.habits ?? [];
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  async function handleLogout() {
    try {
      await logout.mutateAsync();
      await navigate({ to: '/login' });
    } catch {
      // Fehler-Toast wird über onError in der Mutation angezeigt
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">Konto & Darstellung</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Einstellungen</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
          <CardDescription>Du bist mit deinem Google-Konto angemeldet.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14">
                {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
                <AvatarFallback className="text-base">{initials || 'HT'}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{user.name}</p>
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={handleLogout}
              disabled={logout.isPending}
              className="w-full sm:w-auto"
            >
              <LogOut className="h-4 w-4" />
              {logout.isPending ? 'Meldet ab…' : 'Abmelden'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Erscheinungsbild</CardTitle>
          <CardDescription>Wähle zwischen hellem, dunklem oder System-Design.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={theme} onValueChange={(value) => setTheme(value as ThemeMode)}>
            <TabsList className="grid w-full max-w-sm grid-cols-3">
              <TabsTrigger value="system">
                <Monitor className="h-4 w-4" />
                System
              </TabsTrigger>
              <TabsTrigger value="light">
                <Sun className="h-4 w-4" />
                Hell
              </TabsTrigger>
              <TabsTrigger value="dark">
                <Moon className="h-4 w-4" />
                Dunkel
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Archivierte Habits</CardTitle>
          <CardDescription>
            Archivierte Habits behalten ihre Historie und können jederzeit wiederhergestellt werden.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {archivedQuery.isLoading ? (
            <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
          ) : archivedHabits.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aktuell sind keine Habits archiviert.</p>
          ) : (
            <div className="space-y-3">
              {archivedHabits.map((habit, idx) => {
                const colorMeta = HABIT_COLOR_META[habit.color];
                return (
                  <div key={habit.id}>
                    {idx > 0 ? <Separator className="mb-3" /> : null}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                            colorMeta.iconBg,
                            colorMeta.iconText,
                          )}
                        >
                          <HabitIconGlyph icon={habit.icon} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{habit.name}</p>
                          {habit.description ? (
                            <p className="truncate text-xs text-muted-foreground">
                              {habit.description}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updateHabit.isPending}
                          onClick={() =>
                            updateHabit.mutate({ id: habit.id, data: { archived: false } })
                          }
                        >
                          <ArchiveRestore className="h-4 w-4" />
                          Wiederherstellen
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          disabled={deleteHabit.isPending}
                          onClick={() => deleteHabit.mutate({ id: habit.id, permanent: true })}
                          aria-label={`${habit.name} endgültig löschen`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
