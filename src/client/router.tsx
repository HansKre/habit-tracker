import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from '@tanstack/react-router';
import { AppShell } from '@/components/AppShell';
import { useCurrentUser } from '@/lib/queries';
import { HistoryPage } from '@/pages/HistoryPage';
import { LoginPage } from '@/pages/LoginPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TodayPage } from '@/pages/TodayPage';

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

function ProtectedShell({ children }: { children: (user: NonNullable<ReturnType<typeof useCurrentUser>['data']>) => React.ReactNode }) {
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell user={user}>{children(user)}</AppShell>;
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
    return <LoginPage />;
  },
});

const todayRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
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

const routeTree = rootRoute.addChildren([loginRoute, todayRoute, historyRoute, settingsRoute]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
