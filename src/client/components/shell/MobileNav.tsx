import { Link } from '@tanstack/react-router';
import { cn } from '@/lib/utils';
import { isNavItemActive, NAV_ITEMS } from './nav-items';
import { usePathname } from './use-pathname';

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      data-testid="mobile-nav"
    >
      <div className="grid grid-cols-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={cn(
              'flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors',
              isNavItemActive(pathname, to) ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
