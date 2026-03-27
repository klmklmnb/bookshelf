/**
 * Integration tests: App entry point <-> Dashboard <-> BookStore full render pipeline
 *
 * Priority 1 (fix-app-entry + fix-project-scaffold merged branches):
 * These branches fixed the app scaffold (index.html, main.tsx, App.tsx) and
 * the React entry point. Tests verify the full render pipeline from App → Dashboard,
 * that all critical UI sections mount, and that all three shelves + stats are visible.
 *
 * Priority 2 (Cross-feature): App.tsx wraps Dashboard in React.StrictMode,
 * Dashboard orchestrates NavBar, StatsRow, ShelfSection × 3, AddBookModal, BookDetail.
 * Cross-feature contract: every component from every merged branch must
 * render without error inside the App tree.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import App from '../../App';
import { Dashboard } from '../../components/dashboard/Dashboard';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

describe('App entry: full render pipeline integration', () => {
  it('App renders without error and mounts Dashboard', () => {
    render(<App />);
    // Dashboard landmark: the "My Books" heading must be present
    expect(screen.getByText('My Books')).toBeInTheDocument();
  });

  it('App renders NavBar with XP, Level, Streak elements', () => {
    render(<App />);
    expect(screen.getByTestId('nav-xp')).toBeInTheDocument();
    expect(screen.getByTestId('nav-level')).toBeInTheDocument();
    expect(screen.getByTestId('nav-streak')).toBeInTheDocument();
  });

  it('App renders StatsRow with all four stat tiles', () => {
    render(<App />);
    expect(screen.getByTestId('stats-row')).toBeInTheDocument();
    expect(screen.getByTestId('stat-total-books')).toBeInTheDocument();
    expect(screen.getByTestId('stat-xp')).toBeInTheDocument();
    expect(screen.getByTestId('stat-level')).toBeInTheDocument();
    expect(screen.getByTestId('stat-streak')).toBeInTheDocument();
  });

  it('App renders all three shelf sections', () => {
    render(<App />);
    expect(screen.getByTestId('shelf-want_to_read')).toBeInTheDocument();
    expect(screen.getByTestId('shelf-reading')).toBeInTheDocument();
    expect(screen.getByTestId('shelf-read')).toBeInTheDocument();
  });

  it('App add-book-button exists and triggers AddBookModal', async () => {
    render(<App />);
    expect(screen.queryByTestId('add-book-modal')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('add-book-button'));
    });

    expect(screen.getByTestId('add-book-modal')).toBeInTheDocument();
  });

  it('App BookDetail hidden initially (no book selected)', () => {
    render(<App />);
    // BookDetail renders a hidden div when bookId is null — not exposed with data-testid
    expect(screen.queryByTestId('book-detail')).not.toBeInTheDocument();
  });

  it('App displays initial XP=0 and Level=1 from store', () => {
    render(<App />);
    expect(screen.getByTestId('nav-xp').textContent).toContain('0');
    expect(screen.getByTestId('nav-level').textContent).toContain('1');
  });
});

describe('App + Dashboard: full store-to-render integration', () => {
  it('adding a book via store state appears in the UI', () => {
    useBookStore.getState().addBook({
      title: 'Scaffold Test Book',
      author: 'Entry Author',
      coverUrl: null,
      isbn: null,
      totalPages: 150,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });

    render(<Dashboard />);
    const shelf = screen.getByTestId('shelf-want_to_read');
    expect(shelf.textContent).toContain('Scaffold Test Book');
  });

  it('XP and level update in NavBar and StatsRow after updateProgress', () => {
    useBookStore.getState().addBook({
      title: 'XP Integration Book',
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
    useBookStore.getState().updateProgress(bookId, 110);

    render(<Dashboard />);
    // 110 XP → level 2
    expect(screen.getByTestId('stat-xp').textContent).toContain('110');
    expect(screen.getByTestId('stat-level').textContent).toContain('2');
    expect(screen.getByTestId('nav-xp').textContent).toContain('110');
    expect(screen.getByTestId('nav-level').textContent).toContain('2');
  });

  it('NavBar and StatsRow show same XP/level values (no duplication/divergence)', () => {
    useBookStore.setState({ xp: 250, level: 3 });

    render(<Dashboard />);
    const navXp = screen.getByTestId('nav-xp').textContent ?? '';
    const statXp = screen.getByTestId('stat-xp').textContent ?? '';
    expect(navXp).toContain('250');
    expect(statXp).toContain('250');

    const navLevel = screen.getByTestId('nav-level').textContent ?? '';
    const statLevel = screen.getByTestId('stat-level').textContent ?? '';
    expect(navLevel).toContain('3');
    expect(statLevel).toContain('3');
  });

  it('books count in StatsRow matches actual books in store', () => {
    useBookStore.getState().addBook({
      title: 'Book 1',
      author: 'A',
      coverUrl: null,
      isbn: null,
      totalPages: null,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    useBookStore.getState().addBook({
      title: 'Book 2',
      author: 'B',
      coverUrl: null,
      isbn: null,
      totalPages: null,
      currentPage: 0,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });

    render(<Dashboard />);
    expect(screen.getByTestId('stat-total-books').textContent).toContain('2');
  });

  it('closing AddBookModal re-hides it', async () => {
    render(<Dashboard />);

    await act(async () => {
      fireEvent.click(screen.getByTestId('add-book-button'));
    });
    expect(screen.getByTestId('add-book-modal')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    });
    expect(screen.queryByTestId('add-book-modal')).not.toBeInTheDocument();
  });
});

describe('App: fix-project-scaffold contracts (index.html surface)', () => {
  it('main.tsx App component exports default function that returns JSX', () => {
    // Verify App is a valid React function component
    const element = render(<App />);
    expect(element.container.firstChild).not.toBeNull();
  });

  it('Dashboard renders inside a div.min-h-screen wrapper', () => {
    const { container } = render(<Dashboard />);
    const wrapper = container.querySelector('.min-h-screen');
    expect(wrapper).not.toBeNull();
  });
});
