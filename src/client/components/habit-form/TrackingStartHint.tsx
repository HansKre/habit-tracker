type Props = {
  id: string;
};

export function TrackingStartHint({ id }: Props) {
  return (
    <p id={id} className="text-xs text-muted-foreground" data-testid="tracking-start-hint">
      Ab diesem Tag fließt der Habit in Serien, Erfolgsquoten und Heatmaps ein. Bei Zählern gilt
      jeder Tag ohne Eintrag als 0 = Erfolg. Einträge vor diesem Datum werden in der Statistik
      ignoriert. Lässt sich jederzeit ändern – z. B. zurückdatieren, wenn du schon länger trackst.
    </p>
  );
}
