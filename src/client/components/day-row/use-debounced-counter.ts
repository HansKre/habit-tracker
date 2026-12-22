import { useEffect, useRef, useState } from 'react';

export type PendingCounterAction = { type: 'set'; count: number } | { type: 'reset' };

type Commit = (action: PendingCounterAction) => void;

const DEBOUNCE_MS = 250;
const CLEAR_OVERRIDE_MS = 150;

/**
 * Shows rapid +/- taps immediately and sends only the last one after a short pause.
 * A pending action is flushed on unmount so no tap is lost.
 */
export function useDebouncedCounter(serverCount: number | null, commit: Commit) {
  const [override, setOverride] = useState<{
    baseServerCount: number | null;
    targetCount: number | null;
  } | null>(null);

  const pendingRef = useRef<PendingCounterAction | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitRef = useRef(commit);

  useEffect(() => {
    commitRef.current = commit;
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        const action = pendingRef.current;
        pendingRef.current = null;
        if (action) {
          commitRef.current(action);
        }
      }
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const displayCount =
    override && override.baseServerCount === serverCount ? override.targetCount : serverCount;

  function cancel() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    pendingRef.current = null;
    setOverride(null);
  }

  function schedule(action: PendingCounterAction) {
    setOverride({
      baseServerCount: serverCount,
      targetCount: action.type === 'set' ? action.count : null,
    });
    pendingRef.current = action;

    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (!pending) {
        return;
      }
      commitRef.current(pending);
      clearTimerRef.current = setTimeout(() => {
        clearTimerRef.current = null;
        setOverride(null);
      }, CLEAR_OVERRIDE_MS);
    }, DEBOUNCE_MS);
  }

  return { displayCount, schedule, cancel };
}
