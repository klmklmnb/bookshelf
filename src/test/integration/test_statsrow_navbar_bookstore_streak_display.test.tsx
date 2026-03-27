/**
 * Integration tests: StatsRow + NavBar <-> BookStore <-> useStreak
 *
 * Priority 2 & 3: Both StatsRow and NavBar consume BookStore (xp, level, books)
 * AND useStreak (streakCount) simultaneously. These come from different merged
 * branches and must display consistent, correct data.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { StatsRow } from '../../components/layout/StatsRow';
import { NavBar } from '../../components/layout/NavBar';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
  vi.restoreAllMocks();
});

describe('StatsRow <-> BookStore <-> useStreak integration', () => {
  it('StatsRow displays initial state: 0 books, 0 XP, level 1, 0 streak', () => {
    render(<StatsRow />);
    expect(screen.getByTestId('stat-total-books')).toBeInTheDocument();
    expect(screen.getByTestId('stat-xp')).toBeInTheDocument();
    expect(screen.getByTestId('stat-level')).toBeInTheDocument();
    expect(screen.getByTestId('stat-streak')).toBeInTheDocument();

    // Values reflect initial state
    expect(screen.getByTestId('stat-total-books').textContent).toContain('0');
    expect(screen.getByTestId('stat-xp').textContent).toContain('0');
    expect(screen.getByTestId('stat-level').textContent).toContain('1');
  });

  it('StatsRow reflects added books count from BookStore', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Book A',
      author: 'Author A',
      coverUrl: null,
      isbn: null,
      totalPages: 100,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    addBook({
      title: 'Book B',
      author: 'Author B',
      coverUrl: null,
      isbn: null,
      totalPages: 200,
      currentPage: 0,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });

    render(<StatsRow />);
    expect(screen.getByTestId('stat-total-books').textContent).toContain('2');
  });

  it('StatsRow reflects XP and level after updateProgress', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'XP Book',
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
    useBookStore.getState().updateProgress(book.id, 100);

    render(<StatsRow />);
    expect(screen.getByTestId('stat-xp').textContent).toContain('100');
    expect(screen.getByTestId('stat-level').textContent).toContain('2');
  });

  it('StatsRow reads streak from localStorage correctly', () => {
    localStorage.setItem(
      'bookshelf_streak',
      JSON.stringify({ streakCount: 7, lastActiveDate: '2024-03-15' })
    );

    render(<StatsRow />);
    expect(screen.getByTestId('stat-streak').textContent).toContain('7');
  });
});

describe('NavBar <-> BookStore <-> useStreak integration', () => {
  it('NavBar displays XP, level, and streak testids', () => {
    render(<NavBar />);
    expect(screen.getByTestId('nav-xp')).toBeInTheDocument();
    expect(screen.getByTestId('nav-level')).toBeInTheDocument();
    expect(screen.getByTestId('nav-streak')).toBeInTheDocument();
  });

  it('NavBar shows updated XP from BookStore after completing a book', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'NavBar XP Test',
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
    useBookStore.getState().updateProgress(book.id, 100);

    render(<NavBar />);
    // 100 pages + 50 bonus = 150 XP
    expect(screen.getByTestId('nav-xp').textContent).toContain('150');
    // level = floor(150/100)+1 = 2
    expect(screen.getByTestId('nav-level').textContent).toContain('2');
  });

  it('NavBar reads streak from localStorage for display', () => {
    localStorage.setItem(
      'bookshelf_streak',
      JSON.stringify({ streakCount: 3, lastActiveDate: '2024-03-15' })
    );

    render(<NavBar />);
    expect(screen.getByTestId('nav-streak').textContent).toContain('3');
  });
});
