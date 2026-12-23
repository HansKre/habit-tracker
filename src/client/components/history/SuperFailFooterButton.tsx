type Props = {
  count: number;
  onClick: () => void;
};

/** Sits above the card's overlay button so it opens its own list. */
export function SuperFailFooterButton({ count, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative z-10 mt-1 text-xs font-medium text-red-600 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400"
      data-testid="super-fail-footer-button"
    >
      {count} Super-Fail{count === 1 ? '' : 's'}
    </button>
  );
}
