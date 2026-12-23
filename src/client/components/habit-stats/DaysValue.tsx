type Props = { count: number };

export function DaysValue({ count }: Props) {
  return (
    <span data-testid="days-value">
      {count}{' '}
      <span className="text-xs font-normal text-muted-foreground">
        {count === 1 ? 'Tag' : 'Tage'}
      </span>
    </span>
  );
}
