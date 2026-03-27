/**
 * Integration tests: useStreak <-> BookStore <-> BookDetail — daily reading flow
 *
 * Priority 1 (Conflict Resolution): The useStreak hook and BookDetail were merged
 * from separate branches. The streak's consecutive-day detection uses
 * toLocaleDateString for BOTH "today" AND "yesterday", which means mock strategies
 * must account for the fact that `yesterday` is computed via a new Date() that
 * then calls toLocaleDateString. This integration test verifies the end-to-end
 * daily reading flow from reading-progress updates to streak recording, covering
 * the cross-feature contract between these three modules.
 *
 * Priority 2 (Cross-feature): BookDetail.handlePageSubmit calls BOTH
 *   updateProgress (BookStore) AND recordActivity (useStreak) in sequence.
 *   Tests here verify both side-effects fire and their results are coherent.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { renderHook } from '@testing-library/react';
import { BookDetail } from '../../components/book/BookDetail';
import { useBookStore } from '../../store/bookStore';
import { useStreak } from '../../hooks/useStreak';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

function addReadingBook(totalPages: number | null = 200): ReturnType<typeof useBookStore.getState>['books'][number] {
  useBookStore.getState().addBook({
    title: 'Daily Reading Book',
    author: 'Daily Author',
    coverUrl: null,
    isbn: null,
    totalPages,
    currentPage: 0,
    status: 'reading',
    rating: null,
    notes: '',
    finishedAt: null,
  });
  return useBookStore.getState().books[0];
}

describe('useStreak + BookStore: streak storage key contract', () => {
  it('streak uses key bookshelf_streak — separate from bookshelf_books', async () => {
    // Set up streak state
    localStorage.setItem(
      'bookshelf_streak',
      JSON.stringify({ streakCount: 3, lastActiveDate: '2024-03-14' })
    );

    // Set up book store state
    useBookStore.getState().addBook({
      title: 'Key Isolation Test',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: 100,
      currentPage: 0,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });

    // Both keys should be independent
    const streakRaw = localStorage.getItem('bookshelf_streak');
    const booksRaw = localStorage.getItem('bookshelf_books');

    expect(streakRaw).not.toBeNull();
    expect(booksRaw).not.toBeNull();
    expect(streakRaw).not.toBe(booksRaw);

    const streakParsed = JSON.parse(streakRaw!);
    const booksParsed = JSON.parse(booksRaw!);

    expect(streakParsed.streakCount).toBe(3);
    expect(booksParsed.state.books[0].title).toBe('Key Isolation Test');
  });

  it('BookStore updateProgress does NOT touch bookshelf_streak key', () => {
    useBookStore.getState().addBook({
      title: 'Progress Isolation',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: 100,
      currentPage: 0,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const bookId = useBookStore.getState().books[0].id;
    useBookStore.getState().updateProgress(bookId, 50);

    // updateProgress should not write to streak key
    expect(localStorage.getItem('bookshelf_streak')).toBeNull();
  });
});

describe('BookDetail + BookStore + useStreak: page-submit fires both XP and streak', () => {
  it('page-submit updates XP in BookStore AND writes streak to localStorage', async () => {
    const today = '2024-05-10';
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(today);

    const book = addReadingBook(200);

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId('page-input'), { target: { value: '30' } });
      fireEvent.click(screen.getByTestId('page-submit'));
    });

    // BookStore should have XP
    const state = useBookStore.getState();
    expect(state.xp).toBe(30);
    expect(state.books[0].currentPage).toBe(30);

    // useStreak should have recorded today
    const raw = localStorage.getItem('bookshelf_streak');
    expect(raw, 'streak must be written after page submit').not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.lastActiveDate).toBe(today);
    expect(parsed.streakCount).toBe(1);
  });

  it('completing a book via page-submit: XP = pages + 50 bonus, status=read, streak recorded', async () => {
    const today = '2024-05-15';
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(today);

    const book = addReadingBook(50);

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId('page-input'), { target: { value: '50' } });
      fireEvent.click(screen.getByTestId('page-submit'));
    });

    const state = useBookStore.getState();
    // 50 pages + 50 completion bonus
    expect(state.xp).toBe(100);
    expect(state.level).toBe(Math.floor(100 / 100) + 1); // level 2
    expect(state.books[0].status).toBe('read');
    expect(state.books[0].finishedAt).not.toBeNull();

    // Streak also recorded
    const raw = localStorage.getItem('bookshelf_streak');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.streakCount).toBe(1);
    expect(parsed.lastActiveDate).toBe(today);
  });

  it('multiple page-submits on the same day: XP accumulates, streak stays at 1 (idempotent)', async () => {
    const today = '2024-06-01';
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(today);

    const book = addReadingBook(300);

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    // First submission
    await act(async () => {
      fireEvent.change(screen.getByTestId('page-input'), { target: { value: '20' } });
      fireEvent.click(screen.getByTestId('page-submit'));
    });

    // Second submission
    await act(async () => {
      fireEvent.change(screen.getByTestId('page-input'), { target: { value: '40' } });
      fireEvent.click(screen.getByTestId('page-submit'));
    });

    const state = useBookStore.getState();
    // XP: 20 pages first, then 20 more pages (40-20)
    expect(state.xp).toBe(40);
    expect(state.books[0].currentPage).toBe(40);

    // Streak should still be 1 (same-day idempotency)
    const raw = localStorage.getItem('bookshelf_streak');
    const parsed = JSON.parse(raw!);
    expect(parsed.streakCount).toBe(1);
  });

  it('BookDetail renders hidden placeholder for non-existent bookId', () => {
    render(<BookDetail bookId="non-existent-id" onClose={() => {}} />);
    expect(screen.queryByTestId('book-detail')).not.toBeInTheDocument();
  });
});

describe('useStreak hook initial state from localStorage', () => {
  it('existing streak state is loaded from localStorage on init', () => {
    localStorage.setItem(
      'bookshelf_streak',
      JSON.stringify({ streakCount: 5, lastActiveDate: '2024-03-10' })
    );

    const { result } = renderHook(() => useStreak());
    expect(result.current.streakCount).toBe(5);
  });

  it('invalid JSON in bookshelf_streak falls back to initial state', () => {
    localStorage.setItem('bookshelf_streak', 'not-valid-json');
    const { result } = renderHook(() => useStreak());
    expect(result.current.streakCount).toBe(0);
  });

  it('empty bookshelf_streak falls back to streakCount=0', () => {
    // No localStorage set
    const { result } = renderHook(() => useStreak());
    expect(result.current.streakCount).toBe(0);
  });

  it('recordActivity on a fresh session sets streakCount=1', () => {
    const today = '2024-07-04';
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(today);

    const { result } = renderHook(() => useStreak());
    act(() => {
      result.current.recordActivity();
    });

    expect(result.current.streakCount).toBe(1);
    const raw = localStorage.getItem('bookshelf_streak');
    const parsed = JSON.parse(raw!);
    expect(parsed.streakCount).toBe(1);
    expect(parsed.lastActiveDate).toBe(today);
  });
});

describe('BookStore XP and level cross-feature contract with BookDetail', () => {
  it('reading book with null totalPages: page updates accumulate XP but never complete', async () => {
    const book = addReadingBook(null); // unknown pages

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId('page-input'), { target: { value: '100' } });
      fireEvent.click(screen.getByTestId('page-submit'));
    });

    const state = useBookStore.getState();
    // 100 XP for 100 pages, but no completion bonus (totalPages is null)
    expect(state.xp).toBe(100);
    expect(state.books[0].status).toBe('reading'); // still reading, not completed
  });

  it('updateProgress cannot make page go below 0 (clamped)', () => {
    const book = addReadingBook(200);
    // Directly test store boundary via BookStore API
    useBookStore.getState().updateProgress(book.id, -10);
    expect(useBookStore.getState().books[0].currentPage).toBe(0);
  });

  it('updateProgress cannot exceed totalPages (clamped to totalPages)', () => {
    const book = addReadingBook(100);
    useBookStore.getState().updateProgress(book.id, 150);
    expect(useBookStore.getState().books[0].currentPage).toBe(100);
    // Completion bonus: 100 pages + 50 bonus
    expect(useBookStore.getState().xp).toBe(150);
    expect(useBookStore.getState().books[0].status).toBe('read');
  });
});
