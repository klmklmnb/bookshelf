/**
 * Integration tests: ProgressBar <-> BookDetail <-> BookStore
 *
 * Priority 2 & 3: ProgressBar (ui primitive) is consumed by BookDetail (feature component),
 * which reads currentPage/totalPages from BookStore. These three modules are from
 * separate merged branches. Tests verify the data contract at each boundary.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { BookDetail } from '../../components/book/BookDetail';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
});

describe('ProgressBar unit API surface', () => {
  it('renders data-testid="progress-bar"', () => {
    render(<ProgressBar current={0} total={100} />);
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
  });

  it('renders with total=null (indeterminate) without crashing', () => {
    render(<ProgressBar current={0} total={null} />);
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
  });

  it('renders with total=0 (indeterminate guard) without crashing', () => {
    render(<ProgressBar current={0} total={0} />);
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
  });

  it('progress bar inner div width reflects partial progress', () => {
    const { container } = render(<ProgressBar current={50} total={100} />);
    const inner = container.querySelector('[style]') as HTMLElement;
    expect(inner).not.toBeNull();
    expect(inner.style.width).toBe('50%');
  });

  it('progress bar width does not exceed 100% when current > total', () => {
    const { container } = render(<ProgressBar current={150} total={100} />);
    const inner = container.querySelector('[style]') as HTMLElement;
    expect(inner.style.width).toBe('100%');
  });
});

describe('ProgressBar <-> BookDetail <-> BookStore integration', () => {
  it('BookDetail renders ProgressBar with correct initial 0 progress', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Progress Test',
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
    const book = useBookStore.getState().books[0];

    const { container } = render(<BookDetail bookId={book.id} onClose={() => {}} />);
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
    const inner = container.querySelector('[style]') as HTMLElement;
    expect(inner.style.width).toBe('0%');
  });

  it('BookDetail ProgressBar updates after page submission updates store', async () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Progress Update Test',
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
    const book = useBookStore.getState().books[0];

    const { container } = render(<BookDetail bookId={book.id} onClose={() => {}} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId('page-input'), {
        target: { value: '75' },
      });
      fireEvent.click(screen.getByTestId('page-submit'));
    });

    // Store should reflect the update
    expect(useBookStore.getState().books[0].currentPage).toBe(75);

    // ProgressBar inner width should be 75%
    const inner = container.querySelector('[style]') as HTMLElement;
    expect(inner.style.width).toBe('75%');
  });

  it('BookDetail renders indeterminate ProgressBar when book has null totalPages', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Unknown Pages',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: null,
      currentPage: 0,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const book = useBookStore.getState().books[0];

    const { container } = render(<BookDetail bookId={book.id} onClose={() => {}} />);
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument();
    // Indeterminate: no style width attribute on the inner div
    const styledDiv = container.querySelector('[style]');
    expect(styledDiv).toBeNull();
  });
});
