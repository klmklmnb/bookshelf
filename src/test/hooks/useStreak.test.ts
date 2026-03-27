import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useStreak } from '../../hooks/useStreak';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

function mockDate(dateStr: string): void {
  vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(dateStr);
}

describe('useStreak', () => {
  it('first-ever call sets streakCount=1', () => {
    mockDate('2024-03-15');
    const { result } = renderHook(() => useStreak());
    act(() => {
      result.current.recordActivity();
    });
    expect(result.current.streakCount).toBe(1);
  });

  it('same-day call is idempotent (no-op)', () => {
    mockDate('2024-03-15');
    const { result } = renderHook(() => useStreak());
    act(() => {
      result.current.recordActivity();
    });
    act(() => {
      result.current.recordActivity();
    });
    expect(result.current.streakCount).toBe(1);
  });

  it('consecutive day increments streakCount', () => {
    // Set up existing streak from yesterday
    localStorage.setItem(
      'bookshelf_streak',
      JSON.stringify({ streakCount: 1, lastActiveDate: '2024-03-14' })
    );
    // Mock today as the day after
    mockDate('2024-03-15');
    const { result } = renderHook(() => useStreak());
    act(() => {
      result.current.recordActivity();
    });
    expect(result.current.streakCount).toBe(2);
  });

  it('non-consecutive day resets streakCount to 1', () => {
    // Set up existing streak from 3 days ago
    localStorage.setItem(
      'bookshelf_streak',
      JSON.stringify({ streakCount: 5, lastActiveDate: '2024-03-10' })
    );
    mockDate('2024-03-15');
    const { result } = renderHook(() => useStreak());
    act(() => {
      result.current.recordActivity();
    });
    expect(result.current.streakCount).toBe(1);
  });
});
