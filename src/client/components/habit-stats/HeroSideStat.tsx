type Props = {
  label: string;
  value: string;
};

export function HeroSideStat({ label, value }: Props) {
  return (
    <div data-testid="hero-side-stat">
      <p className="text-base font-semibold leading-none tabular-nums">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}
