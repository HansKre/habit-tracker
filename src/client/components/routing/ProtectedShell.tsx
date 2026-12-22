import { Suspense, type ReactNode } from 'react';
import { Navigate } from '@tanstack/react-router';
import type { UserDto } from '@shared/schemas';
import { AppShell } from '@/components/shell/AppShell';
import { useCurrentUser } from '@/lib/queries';
import { LoadingScreen } from './LoadingScreen';
import { RouteFallback } from './RouteFallback';
import { SessionErrorScreen } from './SessionErrorScreen';

type Props = {
  children: (user: UserDto) => ReactNode;
};

/** Renders children inside the app shell once a session exists; otherwise redirects to login. */
export function ProtectedShell({ children }: Props) {
  const { data: user, isLoading, isError, error, refetch } = useCurrentUser();

  if (isLoading) {
    return <LoadingScreen />;
  }
  if (isError) {
    return <SessionErrorScreen message={error.message} onRetry={() => void refetch()} />;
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
