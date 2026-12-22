import { Suspense, type ReactNode } from 'react';
import { Navigate } from '@tanstack/react-router';
import { useCurrentUser } from '@/lib/queries';
import { LoadingScreen } from './LoadingScreen';

type Props = {
  children: ReactNode;
};

/** For pages like login: redirects signed-in users home. */
export function PublicOnlyRoute({ children }: Props) {
  const { data: user, isLoading } = useCurrentUser();
  if (isLoading) {
    return <LoadingScreen />;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Suspense fallback={<LoadingScreen />}>{children}</Suspense>;
}
