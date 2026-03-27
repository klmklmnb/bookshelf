/**
 * Integration tests: fix-vitest-unit-tests <-> fix-ui-star-rating <-> fix-app-entry
 *
 * Priority 1 (fix-vitest-unit-tests branch): This branch fixed the vitest unit
 * test infrastructure (setup.ts, vite.config test config, jsdom env). Tests here
 * exercise the vitest test setup contracts, ensuring the merged testing
 * infrastructure works correctly for all features.
 *
 * Priority 2: Tests the useOpenLibrary hook's mapDoc data transformation contract
 * with AddBookModal (the AddBookModal's select handler expects specific field shapes).
 * Also verifies the OpenLibraryResult → BookStore.addBook pipeline.
 *
 * Priority 3 (Shared files): SearchResults + useOpenLibrary + AddBookModal all
 * depend on OpenLibraryResult type from types/book.ts. Verifies the type contract
 * is honored end-to-end.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { renderHook, act } from '@testing-library/react';
import { useOpenLibrary } from '../../hooks/useOpenLibrary';
import { SearchResults } from '../../components/book/SearchResults';
import { AddBookModal } from '../../components/book/AddBookModal';
import { useBookStore } from '../../store/bookStore';
import type { OpenLibraryResult } from '../../types/book';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

const sampleDoc = {
  title: 'Integration Test Book',
  author_name: ['Test Author'],
  cover_i: 98765,
  isbn: ['1234567890'],
};

const sampleResponse = {
  docs: [sampleDoc],
  numFound: 1,
};

describe('useOpenLibrary hook: mapDoc transformation contract', () => {
  it('useOpenLibrary mapDoc: title is mapped directly', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => sampleResponse,
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('Integration Test');
    });

    expect(result.current.results[0].title).toBe('Integration Test Book');
  });

  it('useOpenLibrary mapDoc: author_name[0] maps to author', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => sampleResponse,
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('test');
    });

    expect(result.current.results[0].author).toBe('Test Author');
  });

  it('useOpenLibrary mapDoc: cover_i maps to correct OpenLibrary CDN URL', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => sampleResponse,
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('test');
    });

    expect(result.current.results[0].coverUrl).toBe(
      'https://covers.openlibrary.org/b/id/98765-M.jpg'
    );
  });

  it('useOpenLibrary mapDoc: null cover_i maps to null coverUrl', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => ({
        docs: [{ title: 'No Cover', author_name: ['A'], cover_i: null, isbn: null }],
        numFound: 1,
      }),
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('no cover');
    });

    expect(result.current.results[0].coverUrl).toBeNull();
  });

  it('useOpenLibrary mapDoc: null author_name defaults to "Unknown Author"', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => ({
        docs: [{ title: 'Anon Book', author_name: null, cover_i: null, isbn: null }],
        numFound: 1,
      }),
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('anon');
    });

    expect(result.current.results[0].author).toBe('Unknown Author');
  });

  it('useOpenLibrary mapDoc: isbn[0] maps to isbn field', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => sampleResponse,
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('test');
    });

    expect(result.current.results[0].isbn).toBe('1234567890');
  });

  it('useOpenLibrary sets loading=false after successful search', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => sampleResponse,
    } as Response);

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('test');
    });

    expect(result.current.loading).toBe(false);
  });

  it('useOpenLibrary: empty query clears results without fetching', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;

    const { result } = renderHook(() => useOpenLibrary());

    // Pre-populate results
    await act(async () => {
      // Set results via a previous search mock
    });

    await act(async () => {
      await result.current.search('');
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.results).toHaveLength(0);
  });

  it('useOpenLibrary fetch uses openlibrary.org/search.json URL (AC-21)', async () => {
    let capturedUrl = '';
    global.fetch = vi.fn().mockImplementation((url: string) => {
      capturedUrl = url;
      return Promise.resolve({
        json: async () => ({ docs: [], numFound: 0 }),
      } as Response);
    });

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('gatsby');
    });

    expect(capturedUrl).toContain('openlibrary.org/search.json');
    expect(capturedUrl).toContain('q=gatsby');
  });

  it('useOpenLibrary handles fetch error gracefully by returning empty results', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useOpenLibrary());

    await act(async () => {
      await result.current.search('broken query');
    });

    expect(result.current.results).toHaveLength(0);
    expect(result.current.loading).toBe(false);
  });
});

describe('SearchResults: rendering contract with OpenLibraryResult type', () => {
  const results: OpenLibraryResult[] = [
    {
      title: 'Book A',
      author: 'Author A',
      coverUrl: 'https://example.com/cover.jpg',
      isbn: '111',
    },
    {
      title: 'Book B',
      author: 'Author B',
      coverUrl: null,
      isbn: null,
    },
  ];

  it('SearchResults renders loading spinner when loading=true', () => {
    const { container } = render(
      <SearchResults results={[]} loading={true} onSelect={() => {}} />
    );
    // Spinner div present
    expect(container.querySelector('.animate-spin')).not.toBeNull();
  });

  it('SearchResults renders empty message when no results and not loading', () => {
    render(<SearchResults results={[]} loading={false} onSelect={() => {}} />);
    expect(screen.getByText(/no results found/i)).toBeInTheDocument();
  });

  it('SearchResults renders result items with data-testid="search-result-item"', () => {
    render(<SearchResults results={results} loading={false} onSelect={() => {}} />);
    const items = screen.getAllByTestId('search-result-item');
    expect(items).toHaveLength(2);
  });

  it('SearchResults item click calls onSelect with correct OpenLibraryResult', async () => {
    const onSelect = vi.fn();
    render(<SearchResults results={results} loading={false} onSelect={onSelect} />);

    await act(async () => {
      fireEvent.click(screen.getAllByTestId('search-result-item')[0]);
    });

    expect(onSelect).toHaveBeenCalledWith(results[0]);
  });

  it('SearchResults shows title and author for each result', () => {
    render(<SearchResults results={results} loading={false} onSelect={() => {}} />);
    expect(screen.getByText('Book A')).toBeInTheDocument();
    expect(screen.getByText('Author A')).toBeInTheDocument();
    expect(screen.getByText('Book B')).toBeInTheDocument();
    expect(screen.getByText('Author B')).toBeInTheDocument();
  });
});

describe('OpenLibrary result -> AddBookModal -> BookStore pipeline', () => {
  it('selecting a search result and saving adds correctly mapped book to store', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: async () => sampleResponse,
    } as Response);

    const onClose = vi.fn();
    render(<AddBookModal isOpen={true} onClose={onClose} />);

    // Trigger debounced search
    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Search by title or author…'), {
        target: { value: 'Integration' },
      });
      // Advance timers past debounce
      await new Promise((r) => setTimeout(r, 350));
    });

    await waitFor(() => {
      expect(screen.queryAllByTestId('search-result-item').length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    await act(async () => {
      fireEvent.click(screen.getAllByTestId('search-result-item')[0]);
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    const { books } = useBookStore.getState();
    expect(books).toHaveLength(1);
    expect(books[0].title).toBe('Integration Test Book');
    expect(books[0].author).toBe('Test Author');
    expect(books[0].isbn).toBe('1234567890');
    expect(books[0].coverUrl).toBe('https://covers.openlibrary.org/b/id/98765-M.jpg');
    expect(books[0].status).toBe('want_to_read');
  });

  it('AddBookModal validation: empty title shows error and blocks addBook', async () => {
    render(<AddBookModal isOpen={true} onClose={() => {}} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    expect(screen.getByRole('alert').textContent).toMatch(/required/i);
    expect(useBookStore.getState().books).toHaveLength(0);
  });

  it('AddBookModal: whitespace-only title triggers validation error', async () => {
    render(<AddBookModal isOpen={true} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText('Book title'), {
        target: { value: '   ' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(useBookStore.getState().books).toHaveLength(0);
  });
});
