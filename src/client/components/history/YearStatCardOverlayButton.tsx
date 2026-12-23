type Props = {
  label: string;
  onClick: () => void;
};

/** Full-card click target; footer links sit above it via `relative z-10`. */
export function YearStatCardOverlayButton({ label, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: Details anzeigen`}
      className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      data-testid="year-stat-card-button"
    />
  );
}
