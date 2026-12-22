type Props = { children: string; muted?: boolean };

export function ValueSuffix({ children, muted = true }: Props) {
  return (
    <span
      className={muted ? 'text-sm font-normal text-muted-foreground' : 'text-sm font-normal'}
      data-testid="value-suffix"
    >
      {children}
    </span>
  );
}
