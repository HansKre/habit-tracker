import type { ReactNode } from 'react';
import type { UserDto } from '@shared/schemas';
import { AppHeader } from './AppHeader';
import { MobileNav } from './MobileNav';
import { OfflineBanner } from './OfflineBanner';

type Props = {
  user: UserDto;
  children: ReactNode;
};

export function AppShell({ user, children }: Props) {
  return (
    <div
      className="min-h-screen bg-background pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pb-8"
      data-testid="app-shell"
    >
      <AppHeader user={user} />
      <OfflineBanner />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8" data-testid="app-main">
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
