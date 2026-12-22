import { Suspense, type ReactNode } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
} from '@tanstack/react-router';
import { isValidDateKey } from '@shared/schemas';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/lib/queries';

const LoginPage = lazyRouteComponent(() => import('@/pages/LoginPage'), 'LoginPage');
const TodayPage = lazyRouteComponent(() => import('@/pages/TodayPage'), 'TodayPage');
const HistoryPage = lazyRouteComponent(() => import('@/pages/HistoryPage'), 'HistoryPage');
const PrivacyPage = lazyRouteComponent(() => import('@/pages/PrivacyPage'), 'PrivacyPage');
const SettingsPage = lazyRouteComponent(() => import('@/pages/SettingsPage'), 'SettingsPage');

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Habit Tracker wird geladen…</p>
      </div>
    </div>
  );
}

function RouteFallback() {
  return (
    <div className="space-y-4" aria-label="Seite wird geladen">
      <div className="h-8 w-52 animate-pulse rounded-lg bg-muted/70" />
      <div className="h-28 animate-pulse rounded-xl border bg-card/60" />
      <div className="h-28 animate-pulse rounded-xl border bg-card/60" />
    </div>
  );
}

function ProtectedShell({
  children,
}: {
  children: (user: NonNullable<ReturnType<typeof useCurrentUser>['data']>) => ReactNode;
}) {
  const { data: user, isLoading, isError, error, refetch } = useCurrentUser();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 text-center shadow-sm">
          <p className="text-base font-semibold">Keine Verbindung</p>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : 'Habit Tracker konnte deine Sitzung gerade nicht laden.'}
          </p>
          <Button type="button" onClick={() => void refetch()}>
            Erneut versuchen
          </Button>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppShell user={user}>
      <Suspense fallback={<RouteFallback />}>{children(user)}</Suspense>
    </AppShell>
  );
}

const rootRoute = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: () => <Navigate to="/" replace />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: function LoginRouteComponent() {
    const { data: user, isLoading } = useCurrentUser();
    if (isLoading) {
      return <LoadingScreen />;
    }
    if (user) {
      return <Navigate to="/" replace />;
    }
    return (
      <Suspense fallback={<LoadingScreen />}>
        <LoginPage />
      </Suspense>
    );
  },
});

const todayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>): { date?: string } => {
    if (typeof search.date === 'string' && isValidDateKey(search.date)) {
      return { date: search.date };
    }
    return {};
  },
  component: () => <ProtectedShell>{() => <TodayPage />}</ProtectedShell>,
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/history',
  component: () => <ProtectedShell>{() => <HistoryPage />}</ProtectedShell>,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: () => <ProtectedShell>{(user) => <SettingsPage user={user} />}</ProtectedShell>,
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/privacy',
  component: () => (
    <Suspense fallback={<LoadingScreen />}>
      <PrivacyPage />
    </Suspense>
  ),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  todayRoute,
  historyRoute,
  settingsRoute,
  privacyRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
