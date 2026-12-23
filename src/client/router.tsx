import { Suspense } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
} from '@tanstack/react-router';
import { isValidDateKey } from '@shared/schemas';
import { LoadingScreen } from '@/components/routing/LoadingScreen';
import { ProtectedShell } from '@/components/routing/ProtectedShell';
import { PublicOnlyRoute } from '@/components/routing/PublicOnlyRoute';
import { validateHistorySearch, validateYearSearch } from '@/lib/history-search';

const LoginPage = lazyRouteComponent(() => import('@/pages/LoginPage'), 'LoginPage');
const TodayPage = lazyRouteComponent(() => import('@/pages/TodayPage'), 'TodayPage');
const HistoryPage = lazyRouteComponent(() => import('@/pages/HistoryPage'), 'HistoryPage');
const PrivacyPage = lazyRouteComponent(() => import('@/pages/PrivacyPage'), 'PrivacyPage');
const HabitDetailPage = lazyRouteComponent(
  () => import('@/pages/HabitDetailPage'),
  'HabitDetailPage',
);
const SettingsPage = lazyRouteComponent(() => import('@/pages/SettingsPage'), 'SettingsPage');

const rootRoute = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: () => <Navigate to="/" replace />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: () => (
    <PublicOnlyRoute>
      <LoginPage />
    </PublicOnlyRoute>
  ),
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
  validateSearch: validateHistorySearch,
  component: () => <ProtectedShell>{() => <HistoryPage />}</ProtectedShell>,
});

const historyHabitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/history/$habitId',
  validateSearch: validateYearSearch,
  component: () => <ProtectedShell>{() => <HabitDetailPage />}</ProtectedShell>,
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
  historyHabitRoute,
  settingsRoute,
  privacyRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  // Module augmentation requires an interface.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface Register {
    router: typeof router;
  }
}
