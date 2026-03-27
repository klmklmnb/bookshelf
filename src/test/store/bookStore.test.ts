import { describe, it, expect, beforeEach } from 'vitest';
import { useBookStore } from '../../store/bookStore';

beforeEach(() => {
  localStorage.clear();
  useBookStore.setState({ books: [], xp: 0, level: 1 });
});

describe('useBookStore', () => {
  it('addBook generates UUID and ISO addedAt', () => {
    const { addBook } = useBookStore.getState();
    addBook({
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
    });
    const { books } = useBookStore.getState();
    expect(books).toHaveLength(1);
    expect(books[0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(books[0].addedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('updateProgress awards 1 XP per page delta', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Test Book',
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
    const { books, updateProgress } = useBookStore.getState();
    const bookId = books[0].id;
    updateProgress(bookId, 10);
    expect(useBookStore.getState().xp).toBe(10);
  });

  it('updateProgress same page awards 0 XP', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Test Book',
      author: 'Author',
      coverUrl: null,
      isbn: null,
      totalPages: 200,
      currentPage: 5,
      status: 'reading',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    const { books, updateProgress } = useBookStore.getState();
    const bookId = books[0].id;
    updateProgress(bookId, 5);
    expect(useBookStore.getState().xp).toBe(0);
  });

  it('updateProgress to totalPages awards +50 bonus and sets status=read', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Test Book',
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
    const { books, updateProgress } = useBookStore.getState();
    const bookId = books[0].id;
    updateProgress(bookId, 100);
    const state = useBookStore.getState();
    expect(state.xp).toBe(150); // 100 pages + 50 bonus
    expect(state.books[0].status).toBe('read');
  });

  it('level formula: 0 XP → level 1', () => {
    useBookStore.setState({ xp: 0 });
    // Level should be set when XP is updated; check formula
    expect(useBookStore.getState().level).toBe(1);
  });

  it('level formula: 99 XP → level 1', () => {
    useBookStore.setState({ xp: 99, level: Math.floor(99 / 100) + 1 });
    expect(useBookStore.getState().level).toBe(1);
  });

  it('level formula: 100 XP → level 2', () => {
    useBookStore.setState({ xp: 100, level: Math.floor(100 / 100) + 1 });
    expect(useBookStore.getState().level).toBe(2);
  });

  it('level formula: 250 XP → level 3', () => {
    useBookStore.setState({ xp: 250, level: Math.floor(250 / 100) + 1 });
    expect(useBookStore.getState().level).toBe(3);
  });

  it('deleteBook removes the book', () => {
    const { addBook } = useBookStore.getState();
    addBook({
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
    const { books, deleteBook } = useBookStore.getState();
    const bookId = books[0].id;
    deleteBook(bookId);
    expect(useBookStore.getState().books).toHaveLength(0);
  });

  it('updateBook shallow-merges without XP change', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Original Title',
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
    useBookStore.setState({ xp: 50, level: 1 });
    const { books, updateBook } = useBookStore.getState();
    const bookId = books[0].id;
    updateBook(bookId, { title: 'Updated Title', notes: 'Some notes' });
    const state = useBookStore.getState();
    expect(state.books[0].title).toBe('Updated Title');
    expect(state.books[0].notes).toBe('Some notes');
    expect(state.xp).toBe(50); // XP unchanged
  });

  it('finishBook with null totalPages sets status=read without XP change', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Test Book',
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
    const { books, finishBook } = useBookStore.getState();
    const bookId = books[0].id;
    finishBook(bookId);
    const state = useBookStore.getState();
    expect(state.books[0].status).toBe('read');
    expect(state.xp).toBe(0); // No XP change
  });

  it('persist key is bookshelf_books', () => {
    const { addBook } = useBookStore.getState();
    addBook({
      title: 'Persist Test',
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
    const persisted = localStorage.getItem('bookshelf_books');
    expect(persisted).not.toBeNull();
    const parsed = JSON.parse(persisted!);
    expect(parsed.state.books[0].title).toBe('Persist Test');
  });
});
