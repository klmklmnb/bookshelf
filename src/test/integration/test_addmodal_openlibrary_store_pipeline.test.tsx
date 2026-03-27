/**
 * Integration tests: AddBookModal <-> useOpenLibrary <-> SearchResults <-> BookStore
 *
 * Priority 2: Cross-feature interactions across the "add book" pipeline.
 * AddBookModal integrates useOpenLibrary (search hook), SearchResults (presentation),
 * and BookStore (addBook action) — all from different merged branches.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { act } from 'react';
import { AddBookModal } from '../../components/book/AddBookModal';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

const mockOpenLibraryResponse = {
  docs: [
    {
      title: 'The Great Gatsby',
      author_name: ['F. Scott Fitzgerald'],
      cover_i: 12345,
      isbn: ['9780743273565'],
    },
  ],
  numFound: 1,
};

describe('AddBookModal <-> useOpenLibrary <-> SearchResults <-> BookStore integration', () => {
  it('AddBookModal renders null when isOpen=false', () => {
    render(<AddBookModal isOpen={false} onClose={() => {}} />);
    expect(screen.queryByTestId('add-book-modal')).not.toBeInTheDocument();
  });

  it('AddBookModal renders when isOpen=true', () => {
    render(<AddBookModal isOpen={true} onClose={() => {}} />);
    expect(screen.getByTestId('add-book-modal')).toBeInTheDocument();
  });

  it('saving without a title shows validation error', async () => {
    render(<AddBookModal isOpen={true} onClose={() => {}} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    // Title error should be displayed
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('alert').textContent).toMatch(/required/i);
    // No book should be added
    expect(useBookStore.getState().books).toHaveLength(0);
  });

  it('manually entering title and saving adds book to store with status want_to_read', async () => {
    const onClose = vi.fn();
    render(<AddBookModal isOpen={true} onClose={onClose} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Book title'), {
        target: { value: 'My Manual Book' },
      });
      fireEvent.change(screen.getByPlaceholderText('Author name'), {
        target: { value: 'Jane Doe' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    const { books } = useBookStore.getState();
    expect(books).toHaveLength(1);
    expect(books[0].title).toBe('My Manual Book');
    expect(books[0].author).toBe('Jane Doe');
    expect(books[0].status).toBe('want_to_read');
    expect(books[0].coverUrl).toBeNull();
    expect(books[0].isbn).toBeNull();
    expect(books[0].currentPage).toBe(0);
    expect(books[0].totalPages).toBeNull();
    expect(books[0].rating).toBeNull();
    expect(onClose).toHaveBeenCalled();
  });

  it('search populates SearchResults and selecting a result fills form fields', async () => {
    // Mock fetch for Open Library
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => mockOpenLibraryResponse,
    } as Response);

    render(<AddBookModal isOpen={true} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Search by title or author…'), {
        target: { value: 'Gatsby' },
      });
    });

    // Wait for debounced search result
    await waitFor(
      () => expect(screen.getByTestId('search-result-item')).toBeInTheDocument(),
      { timeout: 1000 }
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('search-result-item'));
    });

    // Title and author fields should be populated from the selected result
    expect((screen.getByPlaceholderText('Book title') as HTMLInputElement).value).toBe(
      'The Great Gatsby'
    );
    expect((screen.getByPlaceholderText('Author name') as HTMLInputElement).value).toBe(
      'F. Scott Fitzgerald'
    );
  });

  it('after selecting from search results, saving adds book with correct metadata', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => mockOpenLibraryResponse,
    } as Response);

    const onClose = vi.fn();
    render(<AddBookModal isOpen={true} onClose={onClose} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Search by title or author…'), {
        target: { value: 'Gatsby' },
      });
    });

    await waitFor(
      () => expect(screen.getByTestId('search-result-item')).toBeInTheDocument(),
      { timeout: 1000 }
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('search-result-item'));
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    const { books } = useBookStore.getState();
    expect(books).toHaveLength(1);
    expect(books[0].title).toBe('The Great Gatsby');
    expect(books[0].author).toBe('F. Scott Fitzgerald');
    expect(books[0].isbn).toBe('9780743273565');
    expect(books[0].coverUrl).toContain('12345');
    expect(books[0].status).toBe('want_to_read');
    expect(onClose).toHaveBeenCalled();
  });

  it('cancel button resets form and calls onClose', async () => {
    const onClose = vi.fn();
    render(<AddBookModal isOpen={true} onClose={onClose} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Book title'), {
        target: { value: 'Test' },
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    });

    expect(onClose).toHaveBeenCalled();
    expect(useBookStore.getState().books).toHaveLength(0);
  });

  it('addBook generates UUID id and ISO 8601 addedAt timestamp', async () => {
    const onClose = vi.fn();
    render(<AddBookModal isOpen={true} onClose={onClose} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Book title'), {
        target: { value: 'UUID Test Book' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    const { books } = useBookStore.getState();
    expect(books[0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(books[0].addedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
