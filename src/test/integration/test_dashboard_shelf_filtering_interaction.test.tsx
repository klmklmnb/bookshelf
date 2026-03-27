/**
 * Integration tests: Dashboard orchestration, ShelfSection filtering, and
 * cross-component state coherence.
 *
 * Priority 2 & 3: Dashboard (merged branch 17/24) integrates ShelfSection,
 * StatsRow, NavBar, AddBookModal, and BookDetail. Tests verify that books
 * added via the store appear in the correct shelf, that status changes propagate
 * to the right shelf, and that the add-book CTA triggers the modal.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { Dashboard } from '../../components/dashboard/Dashboard';
import { ShelfSection } from '../../components/layout/ShelfSection';
import { useBookStore } from '../../store/bookStore';
import type { Book } from '../../types/book';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

function makeBook(overrides: Partial<Book> = {}): Omit<Book, 'id' | 'addedAt'> {
  return {
    title: 'Test Book',
    author: 'Test Author',
    coverUrl: null,
    isbn: null,
    totalPages: 100,
    currentPage: 0,
    status: 'want_to_read',
    rating: null,
    notes: '',
    finishedAt: null,
    ...overrides,
  };
}

describe('Dashboard: shelf filtering and display', () => {
  it('all three shelf sections are rendered', () => {
    render(<Dashboard />);
    expect(screen.getByTestId('shelf-want_to_read')).toBeInTheDocument();
    expect(screen.getByTestId('shelf-reading')).toBeInTheDocument();
    expect(screen.getByTestId('shelf-read')).toBeInTheDocument();
  });

  it('add-book-button opens AddBookModal', async () => {
    render(<Dashboard />);
    expect(screen.queryByTestId('add-book-modal')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('add-book-button'));
    });

    expect(screen.getByTestId('add-book-modal')).toBeInTheDocument();
  });

  it('book in want_to_read status appears in want_to_read shelf', () => {
    useBookStore.getState().addBook(makeBook({ status: 'want_to_read' }));
    const book = useBookStore.getState().books[0];

    render(<Dashboard />);
    const shelf = screen.getByTestId('shelf-want_to_read');
    expect(shelf.querySelector(`[data-testid="book-card-${book.id}"]`)).not.toBeNull();
  });

  it('book in reading status appears in reading shelf only', () => {
    useBookStore.getState().addBook(makeBook({ status: 'reading' }));
    const book = useBookStore.getState().books[0];

    render(<Dashboard />);
    const readingShelf = screen.getByTestId('shelf-reading');
    const wantShelf = screen.getByTestId('shelf-want_to_read');
    const readShelf = screen.getByTestId('shelf-read');

    expect(readingShelf.querySelector(`[data-testid="book-card-${book.id}"]`)).not.toBeNull();
    expect(wantShelf.querySelector(`[data-testid="book-card-${book.id}"]`)).toBeNull();
    expect(readShelf.querySelector(`[data-testid="book-card-${book.id}"]`)).toBeNull();
  });

  it('books are distributed across shelves based on status', () => {
    useBookStore.getState().addBook(makeBook({ title: 'Want Book', status: 'want_to_read' }));
    useBookStore.getState().addBook(makeBook({ title: 'Reading Book', status: 'reading' }));
    useBookStore.getState().addBook(makeBook({ title: 'Read Book', status: 'read' }));

    render(<Dashboard />);
    const wantShelf = screen.getByTestId('shelf-want_to_read');
    const readingShelf = screen.getByTestId('shelf-reading');
    const readShelf = screen.getByTestId('shelf-read');

    expect(wantShelf.textContent).toContain('Want Book');
    expect(readingShelf.textContent).toContain('Reading Book');
    expect(readShelf.textContent).toContain('Read Book');

    // No cross-contamination
    expect(wantShelf.textContent).not.toContain('Reading Book');
    expect(readingShelf.textContent).not.toContain('Want Book');
  });

  it('clicking a book card opens BookDetail with that book', async () => {
    useBookStore.getState().addBook(makeBook({ title: 'Click Me', status: 'want_to_read' }));
    const book = useBookStore.getState().books[0];

    render(<Dashboard />);

    await act(async () => {
      fireEvent.click(screen.getByTestId(`book-card-${book.id}`));
    });

    expect(screen.getByTestId('book-detail')).toBeInTheDocument();
  });
});

describe('ShelfSection: API contract and rendering', () => {
  it('renders empty state with CTA when no books', () => {
    const onAddBook = vi.fn();
    render(
      <ShelfSection
        status="want_to_read"
        label="Want to Read"
        books={[]}
        onBookClick={() => {}}
        onAddBook={onAddBook}
      />
    );

    expect(screen.getByTestId('add-book-cta-want_to_read')).toBeInTheDocument();
    expect(screen.getByText('No books here yet.')).toBeInTheDocument();
  });

  it('CTA button calls onAddBook when clicked', async () => {
    const onAddBook = vi.fn();
    render(
      <ShelfSection
        status="reading"
        label="Reading"
        books={[]}
        onBookClick={() => {}}
        onAddBook={onAddBook}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('add-book-cta-reading'));
    });

    expect(onAddBook).toHaveBeenCalled();
  });

  it('renders book cards for provided books list', () => {
    const books: Book[] = [
      {
        id: 'test-id-1',
        title: 'Book One',
        author: 'Author One',
        coverUrl: null,
        isbn: null,
        totalPages: 100,
        currentPage: 0,
        status: 'reading',
        rating: null,
        notes: '',
        addedAt: '2024-01-01T00:00:00.000Z',
        finishedAt: null,
      },
    ];

    render(
      <ShelfSection
        status="reading"
        label="Reading"
        books={books}
        onBookClick={() => {}}
        onAddBook={() => {}}
      />
    );

    expect(screen.getByTestId('book-card-test-id-1')).toBeInTheDocument();
    expect(screen.getByText('Book One')).toBeInTheDocument();
    expect(screen.getByText('Author One')).toBeInTheDocument();
  });

  it('clicking book card invokes onBookClick with the book id', async () => {
    const onBookClick = vi.fn();
    const books: Book[] = [
      {
        id: 'click-test-id',
        title: 'Clickable Book',
        author: 'Author',
        coverUrl: null,
        isbn: null,
        totalPages: 100,
        currentPage: 0,
        status: 'read',
        rating: null,
        notes: '',
        addedAt: '2024-01-01T00:00:00.000Z',
        finishedAt: '2024-02-01T00:00:00.000Z',
      },
    ];

    render(
      <ShelfSection
        status="read"
        label="Read"
        books={books}
        onBookClick={onBookClick}
        onAddBook={() => {}}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('book-card-click-test-id'));
    });

    expect(onBookClick).toHaveBeenCalledWith('click-test-id');
  });
});
