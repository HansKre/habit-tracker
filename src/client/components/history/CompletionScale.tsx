import { cn } from '@/lib/utils';
import { COMPLETION_LEVEL_CLASSES, COMPLETION_LEVELS } from './day-cell-styles';

export function CompletionScale() {
  return (
    <span className="inline-flex items-center gap-1.5" data-testid="completion-scale">
      <span>Wenig</span>
      <span className="inline-flex gap-[2px]" aria-hidden="true">
        {COMPLETION_LEVELS.map((level) => (
          <span
            key={level}
            className={cn('h-3 w-3 rounded border', COMPLETION_LEVEL_CLASSES[level])}
          />
        ))}
      </span>
      <span>Alle Habits erledigt</span>
    </span>
  );
}
