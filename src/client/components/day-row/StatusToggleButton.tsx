import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props = {
  title: string;
  ariaLabel: string;
  pressed: boolean;
  /** Keeps an open note input focused so its draft is sent along with the click. */
  preserveFocus: boolean;
  activeClassName: string;
  idleClassName: string;
  className?: string;
  onClick: () => void;
  children: ReactNode;
};

export function StatusToggleButton({
  title,
  ariaLabel,
  pressed,
  preserveFocus,
  activeClassName,
  idleClassName,
  className,
  onClick,
  children,
}: Props) {
  return (
    <button
      type="button"
      title={title}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      data-testid="status-toggle-button"
      onMouseDown={(e) => {
        if (preserveFocus) {
          e.preventDefault();
        }
      }}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 items-center justify-center rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        pressed ? activeClassName : idleClassName,
        className ?? 'w-7',
      )}
    >
      {children}
    </button>
  );
}
