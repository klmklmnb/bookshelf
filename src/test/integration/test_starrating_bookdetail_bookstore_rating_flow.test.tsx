/**
 * Integration tests: StarRating UI primitive <-> BookDetail <-> BookStore
 *
 * Priority 1 (fix-ui-star-rating merged branch): The StarRating component
 * was a dedicated fix branch. It must integrate correctly with BookDetail
 * (which renders rating buttons directly) and with BookStore's updateBook action.
 * Also tests that StarRating as a standalone component correctly communicates
 * with BookStore via the updateBook handler — verifying the interface contract
 * between the UI primitive and the store.
 *
 * Priority 3 (Shared file): Both StarRating and BookDetail reference rating
 * state. BookDetail has inline rating buttons (rating-1..rating-5) while the
 * standalone StarRating component is the canonical UI primitive. Tests verify
 * both pathways write to and read from the BookStore consistently.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { StarRating } from '../../components/ui/StarRating';
import { BookDetail } from '../../components/book/BookDetail';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

function addBook(overrides: Record<string, unknown> = {}) {
  useBookStore.getState().addBook({
    title: 'StarRating Test Book',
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

describe('StarRating + BookStore: rating persistence integration', () => {
  it('StarRating onChange callback wired to updateBook saves rating to store', async () => {
    const book = addBook();
    const handleChange = (n: number | null) => {
      useBookStore.getState().updateBook(book.id, { rating: n });
    };

    render(<StarRating value={null} onChange={handleChange} />);

    await act(async () => {
      fireEvent.click(screen.getByLabelText('Rate 5 stars'));
    });

    expect(useBookStore.getState().books[0].rating).toBe(5);
  });

  it('StarRating toggle (same star click) wires null rating to store', async () => {
    const book = addBook();
    useBookStore.getState().updateBook(book.id, { rating: 3 });

    const handleChange = (n: number | null) => {
      useBookStore.getState().updateBook(book.id, { rating: n });
    };

    render(<StarRating value={3} onChange={handleChange} />);

    await act(async () => {
      fireEvent.click(screen.getByLabelText('Rate 3 stars'));
    });

    expect(useBookStore.getState().books[0].rating).toBeNull();
  });

  it('StarRating data-testid="star-rating" is present', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    expect(screen.getByTestId('star-rating')).toBeInTheDocument();
  });
});

describe('BookDetail inline rating buttons <-> BookStore integration', () => {
  it('clicking rating-3 sets book rating to 3 in store', async () => {
    const book = addBook();

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('rating-3'));
    });

    expect(useBookStore.getState().books[0].rating).toBe(3);
  });

  it('clicking the same rating button twice toggles rating to null', async () => {
    const book = addBook();
    useBookStore.getState().updateBook(book.id, { rating: 5 });

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    // rating-5 is currently pressed=true
    const btn5 = screen.getByTestId('rating-5');
    expect(btn5.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      fireEvent.click(btn5);
    });

    expect(useBookStore.getState().books[0].rating).toBeNull();
  });

  it('aria-pressed reflects the current rating from store', () => {
    const book = addBook();
    useBookStore.getState().updateBook(book.id, { rating: 2 });

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    expect(screen.getByTestId('rating-1').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('rating-2').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('rating-3').getAttribute('aria-pressed')).toBe('false');
  });

  it('rating change via BookDetail does not affect XP in store', async () => {
    const book = addBook();
    useBookStore.setState({ xp: 42, level: 1 });

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('rating-4'));
    });

    expect(useBookStore.getState().xp).toBe(42); // XP must not change
  });

  it('rating is persisted to localStorage via zustand persist middleware', async () => {
    const book = addBook();

    render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('rating-5'));
    });

    const raw = localStorage.getItem('bookshelf_books');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.state.books[0].rating).toBe(5);
  });
});

describe('StarRating and BookDetail rating: readOnly mode contract', () => {
  it('StarRating readOnly=true disables all buttons and does not call onChange', async () => {
    const onChange = vi.fn();
    render(<StarRating value={3} onChange={onChange} readOnly={true} />);

    const buttons = screen.getAllByRole('button');
    for (const btn of buttons) {
      expect(btn).toBeDisabled();
    }

    // Attempting a click should not fire onChange
    await act(async () => {
      fireEvent.click(buttons[0]);
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('StarRating readOnly=false (default) enables buttons', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    const buttons = screen.getAllByRole('button');
    for (const btn of buttons) {
      expect(btn).not.toBeDisabled();
    }
  });
});

describe('StarRating fix-ui-star-rating: data-testid contract', () => {
  it('StarRating has data-testid="star-rating" (AC-10 contract)', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    const container = screen.getByTestId('star-rating');
    expect(container).toBeInTheDocument();
  });

  it('StarRating renders exactly 5 star buttons', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);
  });

  it('each star button has a descriptive aria-label', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    for (let n = 1; n <= 5; n++) {
      const label = n === 1 ? 'Rate 1 star' : `Rate ${n} stars`;
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });
});
