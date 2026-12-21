import { useSyncExternalStore } from 'react';

export interface RestTimerState {
  /** When the rest ends, in ms since epoch. */
  endsAt: number;
  /** Planned length, for the label. */
  durationSeconds: number;
}

/**
 * The rest countdown lives outside the screen, so it keeps running while the
 * user looks at another exercise or leaves the session screen.
 */
let state: RestTimerState | null = null;
const listeners = new Set<() => void>();

function emit(next: RestTimerState | null) {
  state = next;
  listeners.forEach((notify) => notify());
}

export const restTimer = {
  start(seconds: number, now = Date.now()) {
    emit({ endsAt: now + seconds * 1000, durationSeconds: seconds });
  },
  /** Adds or removes time; stops when nothing is left. */
  adjust(deltaSeconds: number, now = Date.now()) {
    if (!state) return;
    const endsAt = state.endsAt + deltaSeconds * 1000;
    emit(endsAt <= now ? null : { ...state, endsAt });
  },
  stop() {
    emit(null);
  },
  get(): RestTimerState | null {
    return state;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useRestTimer(): RestTimerState | null {
  return useSyncExternalStore(restTimer.subscribe, restTimer.get);
}

/** Whole seconds left, never negative. */
export function secondsLeft(timer: RestTimerState, now: number): number {
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}
