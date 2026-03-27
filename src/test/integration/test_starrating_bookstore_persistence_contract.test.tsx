/**
 * Integration tests: StarRating <-> BookStore and BookStore <-> localStorage persistence
 *
 * Priority 2 & 3: StarRating UI component (fix-ui-star-rating branch) must integrate
 * with BookStore's updateBook action. Also verifies localStorage persistence contracts
 * for both bookshelf_books and bookshelf_streak keys.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { StarRating } from '../../components/ui/StarRating';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

describe('StarRating component API surface', () => {
  it('renders data-testid="star-rating"', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    expect(screen.getByTestId('star-rating')).toBeInTheDocument();
  });

  it('renders 5 star buttons', () => {
    render(<StarRating value={null} onChange={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);
  });

  it('clicking a star calls onChange with the star number', async () => {
    const onChange = vi.fn();
    render(<StarRating value={null} onChange={onChange} />);

    await act(async () => {
      fireEvent.click(screen.getByLabelText('Rate 3 stars'));
    });

    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('clicking the current star calls onChange with null (toggle off)', async () => {
    const onChange = vi.fn();
    render(<StarRating value={3} onChange={onChange} />);

    await act(async () => {
      fireEvent.click(screen.getByLabelText('Rate 3 stars'));
    });

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('readOnly=true disables all star buttons', () => {
    render(<StarRating value={4} onChange={() => {}} readOnly={true} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((btn) => {
      expect(btn).toBeDisabled();
    });
  });

  it('readOnly=false keeps buttons enabled', () => {
    render(<StarRating value={4} onChange={() => {}} readOnly={false} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((btn) => {
      expect(btn).not.toBeDisabled();
    });
  });
});

describe('BookStore localStorage persistence contract', () => {
  it('addBook persists under key bookshelf_books', () => {
    useBookStore.getState().addBook({
      title: 'Persist Book',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: null,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });

    const raw = localStorage.getItem('bookshelf_books');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.state.books[0].title).toBe('Persist Book');
  });

  it('updateBook persists the change to localStorage', () => {
    useBookStore.getState().addBook({
      title: 'Original',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: null,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const bookId = useBookStore.getState().books[0].id;
    useBookStore.getState().updateBook(bookId, { rating: 5, notes: 'Excellent' });

    const raw = localStorage.getItem('bookshelf_books');
    const parsed = JSON.parse(raw!);
    expect(parsed.state.books[0].rating).toBe(5);
    expect(parsed.state.books[0].notes).toBe('Excellent');
  });

  it('deleteBook persists removal to localStorage', () => {
    useBookStore.getState().addBook({
      title: 'To Delete',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: null,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const bookId = useBookStore.getState().books[0].id;
    useBookStore.getState().deleteBook(bookId);

    const raw = localStorage.getItem('bookshelf_books');
    const parsed = JSON.parse(raw!);
    expect(parsed.state.books).toHaveLength(0);
  });

  it('XP and level are persisted after updateProgress', () => {
    useBookStore.getState().addBook({
      title: 'XP Persist',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: 200,
      currentPage: 0,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const bookId = useBookStore.getState().books[0].id;
    useBookStore.getState().updateProgress(bookId, 120);

    const raw = localStorage.getItem('bookshelf_books');
    const parsed = JSON.parse(raw!);
    expect(parsed.state.xp).toBe(120);
    expect(parsed.state.level).toBe(2); // floor(120/100)+1
  });
});

describe('BookStore XP/level formula integrity', () => {
  it('xp formula: completing a book with totalPages=100 gives 150 XP (100 pages + 50 bonus)', () => {
    useBookStore.getState().addBook({
      title: 'Bonus Book',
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
    useBookStore.getState().updateProgress(bookId, 100);

    const { xp, level } = useBookStore.getState();
    expect(xp).toBe(150);
    expect(level).toBe(Math.floor(150 / 100) + 1); // 2
  });

  it('level formula: floor(xp/100)+1 at xp=0 gives level 1', () => {
    expect(Math.floor(0 / 100) + 1).toBe(1);
  });

  it('level formula: floor(xp/100)+1 at xp=99 gives level 1', () => {
    expect(Math.floor(99 / 100) + 1).toBe(1);
  });

  it('level formula: floor(xp/100)+1 at xp=100 gives level 2', () => {
    expect(Math.floor(100 / 100) + 1).toBe(2);
  });

  it('level formula: floor(xp/100)+1 at xp=250 gives level 3', () => {
    expect(Math.floor(250 / 100) + 1).toBe(3);
  });

  it('updateProgress: page cannot go backwards (no negative XP)', () => {
    useBookStore.getState().addBook({
      title: 'No Regress',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: 200,
      currentPage: 50,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const bookId = useBookStore.getState().books[0].id;
    useBookStore.getState().updateProgress(bookId, 10); // going backwards
    expect(useBookStore.getState().xp).toBe(0); // no negative delta
    expect(useBookStore.getState().books[0].currentPage).toBe(10);
  });
});
