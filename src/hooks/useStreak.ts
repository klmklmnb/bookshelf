import React from 'react';
import type { StreakState } from '../types/book';

const STORAGE_KEY = 'bookshelf_streak';

export function useStreak(): {
  streakCount: number;
  recordActivity: () => void;
} {
  const [state, setState] = React.useState<StreakState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { streakCount: 0, lastActiveDate: '' };
      return JSON.parse(raw) as StreakState;
    } catch {
      return { streakCount: 0, lastActiveDate: '' };
    }
  });

  const recordActivity = React.useCallback(() => {
    const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD local time
    setState((prev) => {
      if (prev.lastActiveDate === today) return prev; // idempotent same-day

      const yesterday = (() => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d.toLocaleDateString('en-CA');
      })();

      const next: StreakState = {
        lastActiveDate: today,
        streakCount:
          prev.lastActiveDate === yesterday
            ? prev.streakCount + 1 // consecutive day
            : 1, // first call OR streak broken
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { streakCount: state.streakCount, recordActivity };
}
