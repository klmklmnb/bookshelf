/**
 * Integration tests: BookDetail <-> BookStore <-> useStreak
 *
 * Priority 1 & 2: These three features are merged from separate branches
 * and interact at the critical path of progress updates triggering both
 * XP gains (store) and streak recording (hook).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { BookDetail } from '../../components/book/BookDetail';
import { useBookStore } from '../../store/bookStore';

// Reset store and localStorage before each test
beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

function addTestBook(overrides: Partial<Parameters<typeof useBookStore.getState>['books'][number]> = {}) {
  const { addBook } = useBookStore.getState();
  addBook({
    title: 'Integration Test Book',
    author: 'Test Author',
    coverUrl: null,
    isbn: null,
    totalPages: 200,
    currentPage: 0,
    status: 'reading',
    rating: null,
    notes: '',
    finishedAt: null,
    ...overrides,
  });
  return useBookStore.getState().books[0];
}

describe('BookDetail <-> BookStore <-> useStreak integration', () => {
  it('submitting a page update via BookDetail increments XP in the store', async () => {
    const book = addTestBook();

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    const pageInput = screen.getByTestId('page-input');
    const submitButton = screen.getByTestId('page-submit');

    await act(async () => {
      fireEvent.change(pageInput, { target: { value: '50' } });
      fireEvent.click(submitButton);
    });

    const state = useBookStore.getState();
    expect(state.xp).toBe(50);
    expect(state.books[0].currentPage).toBe(50);
  });

  it('completing a book via BookDetail awards +50 bonus XP and sets status to read', async () => {
    const book = addTestBook({ totalPages: 100, currentPage: 0 });

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    const pageInput = screen.getByTestId('page-input');
    const submitButton = screen.getByTestId('page-submit');

    await act(async () => {
      fireEvent.change(pageInput, { target: { value: '100' } });
      fireEvent.click(submitButton);
    });

    const state = useBookStore.getState();
    expect(state.xp).toBe(150); // 100 pages + 50 bonus
    expect(state.books[0].status).toBe('read');
    expect(state.books[0].finishedAt).not.toBeNull();
  });

  it('BookDetail page submission records streak activity in localStorage', async () => {
    const mockDate = '2024-03-15';
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(mockDate);

    const book = addTestBook();

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    const pageInput = screen.getByTestId('page-input');
    const submitButton = screen.getByTestId('page-submit');

    await act(async () => {
      fireEvent.change(pageInput, { target: { value: '10' } });
      fireEvent.click(submitButton);
    });

    const raw = localStorage.getItem('bookshelf_streak');
    expect(raw, 'streak should be persisted after page update').not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.lastActiveDate).toBe(mockDate);
    expect(parsed.streakCount).toBe(1);
  });

  it('deleting a book from BookDetail removes it from the store', async () => {
    const book = addTestBook();
    const onClose = vi.fn();

    render(<BookDetail bookId={book.id} onClose={onClose} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('delete-button'));
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('confirm-delete'));
    });

    expect(useBookStore.getState().books).toHaveLength(0);
    expect(onClose).toHaveBeenCalled();
  });

  it('rating update via BookDetail persists to the store without XP change', async () => {
    const book = addTestBook();
    useBookStore.setState({ xp: 30, level: 1 });

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('rating-4'));
    });

    const state = useBookStore.getState();
    expect(state.books[0].rating).toBe(4);
    expect(state.xp).toBe(30); // XP unchanged
  });

  it('status change via BookDetail select updates store status', async () => {
    const book = addTestBook({ status: 'want_to_read' });

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId('status-select'), {
        target: { value: 'reading' },
      });
    });

    expect(useBookStore.getState().books[0].status).toBe('reading');
  });

  it('notes change via BookDetail persists notes to store', async () => {
    const book = addTestBook();

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId('notes-textarea'), {
        target: { value: 'Great read!' },
      });
    });

    expect(useBookStore.getState().books[0].notes).toBe('Great read!');
  });

  it('BookDetail renders null placeholder when bookId is null', () => {
    const { container } = render(<BookDetail bookId={null} onClose={() => {}} />);
    // Should render a hidden div, no visible content
    expect(screen.queryByTestId('book-detail')).not.toBeInTheDocument();
    expect(container.querySelector('[style*="display: none"]')).not.toBeNull();
  });
});
