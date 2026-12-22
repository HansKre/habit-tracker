import {
  ArchiveRestore,
  CheckCircle2,
  Download,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  Share,
  Smartphone,
  Sun,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import type { HabitDto, UserDto } from '@shared/schemas';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HABIT_COLOR_META, HabitIconGlyph } from '@/lib/habit-meta';
import { usePwa } from '@/lib/pwa';
import { useDeleteHabit, useHabitsList, useLogout, useUpdateHabit } from '@/lib/queries';
import { useTheme, type ThemeMode } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function SettingsPage({ user }: { user: UserDto }) {
  const { theme, setTheme } = useTheme();
  const {
    isOnline,
    isInstalled,
    canPromptInstall,
    isIosSafari,
    updateAvailable,
    promptInstall,
    applyUpdate,
  } = usePwa();
  const logout = useLogout();
  const archivedQuery = useHabitsList(true);
  const updateHabit = useUpdateHabit();
  const deleteHabit = useDeleteHabit();

  const archivedHabits = archivedQuery.data?.habits ?? [];
  const [habitToDelete, setHabitToDelete] = useState<HabitDto | null>(null);

  function confirmPermanentDelete() {
    if (!habitToDelete) {
      return;
    }
    deleteHabit.mutate(
      { id: habitToDelete.id, permanent: true },
      { onSettled: () => setHabitToDelete(null) },
    );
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
              <UserAvatar user={user} className="h-14 w-14" fallbackClassName="text-base" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{user.name}</p>
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => logout.mutate()}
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
          <CardTitle>App & Installation</CardTitle>
          <CardDescription>
            Nutze Habit Tracker als installierte App mit schnellem Start und Offline-Lesemodus.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {updateAvailable ? (
            <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <p className="font-medium text-foreground">Neue App-Version verfügbar</p>
                <p className="text-xs text-muted-foreground">
                  Aktualisiere jetzt, um die neueste Version zu laden.
                </p>
              </div>
              <Button size="sm" onClick={applyUpdate} className="w-full sm:w-auto">
                <RefreshCw className="h-4 w-4" />
                Update jetzt installieren
              </Button>
            </div>
          ) : null}

          {isInstalled ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Habit Tracker ist als App installiert.</span>
            </div>
          ) : canPromptInstall ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Smartphone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Installiere Habit Tracker direkt auf deinem Gerät.</span>
              </div>
              <Button
                type="button"
                onClick={() => void promptInstall()}
                className="w-full sm:w-auto"
              >
                <Download className="h-4 w-4" />
                App installieren
              </Button>
            </div>
          ) : isIosSafari ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground">
              <Share className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Tippe in Safari auf <strong className="text-foreground">„Teilen“</strong> und
                wähle <strong className="text-foreground">„Zum Home-Bildschirm“</strong>, um
                Habit Tracker wie eine native App zu nutzen.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-3 text-sm text-muted-foreground">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Du kannst Habit Tracker über das Browser-Menü („App installieren“ / „Zum
                Startbildschirm hinzufügen“) installieren.
              </span>
            </div>
          )}

          <Separator />

          <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
            {isOnline ? (
              <Wifi className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
            ) : (
              <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            )}
            <span>
              <strong className="font-medium text-foreground">
                {isOnline ? 'Online' : 'Offline'}
              </strong>{' '}
              · Offline-Lesemodus aktiv: Zuletzt geladene Habits und Statistiken bleiben offline
              verfügbar und werden beim Abmelden automatisch gelöscht.
            </span>
          </div>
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
                          onClick={() => setHabitToDelete(habit)}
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
      <Card>
        <CardHeader>
          <CardTitle>Datenschutz</CardTitle>
          <CardDescription>
            Welche Daten gespeichert werden und wie lokale Daten gelöscht werden.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link to="/privacy">Datenschutzhinweise lesen</Link>
          </Button>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={habitToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setHabitToDelete(null);
          }
        }}
        title="Habit endgültig löschen?"
        description={
          <p>
            „{habitToDelete?.name}“ und die gesamte Historie werden dauerhaft gelöscht. Das kann
            nicht rückgängig gemacht werden.
          </p>
        }
        confirmLabel="Endgültig löschen"
        destructive
        pending={deleteHabit.isPending}
        onConfirm={confirmPermanentDelete}
      />
    </div>
  );
}
