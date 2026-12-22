import type { UserDto } from '@shared/schemas';
import { BrandLink } from './BrandLink';
import { DesktopNav } from './DesktopNav';
import { HeaderUserLink } from './HeaderUserLink';
import { ThemeToggleButton } from './ThemeToggleButton';

type Props = {
  user: UserDto;
};

export function AppHeader({ user }: Props) {
  return (
    <header
      className="sticky top-0 z-40 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md"
      data-testid="app-header"
    >
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandLink />
          <DesktopNav />
        </div>
        <div className="flex items-center gap-2" data-testid="app-header-actions">
          <ThemeToggleButton />
          <HeaderUserLink user={user} />
        </div>
      </div>
    </header>
  );
}
