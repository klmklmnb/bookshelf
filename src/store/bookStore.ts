import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type { Book, ReadingStatus } from '../types/book';

export interface BookStore {
  // State
  books: Book[];
  xp: number;
  level: number;

  // Actions
  addBook: (draft: Omit<Book, 'id' | 'addedAt'>) => void;
  updateBook: (id: string, delta: Partial<Book>) => void;
  deleteBook: (id: string) => void;
  updateProgress: (id: string, page: number) => void;
  finishBook: (id: string) => void;
}

export const useBookStore = create<BookStore>()(
  persist(
    (set, get) => ({
      books: [],
      xp: 0,
      level: 1,

      addBook: (draft: Omit<Book, 'id' | 'addedAt'>) => {
        const newBook: Book = {
          ...draft,
          id: uuidv4(),
          addedAt: new Date().toISOString(),
        };
        set((state) => ({ books: [...state.books, newBook] }));
      },

      updateBook: (id: string, delta: Partial<Book>) => {
        set((state) => ({
          books: state.books.map((b) =>
            b.id === id ? { ...b, ...delta } : b
          ),
        }));
      },

      deleteBook: (id: string) => {
        set((state) => ({
          books: state.books.filter((b) => b.id !== id),
        }));
      },

      updateProgress: (id: string, page: number) => {
        const state = get();
        const book = state.books.find((b) => b.id === id);
        if (!book) return;

        const clampedPage = book.totalPages !== null
          ? Math.min(Math.max(0, page), book.totalPages)
          : Math.max(0, page);

        const pageDelta = Math.max(0, clampedPage - book.currentPage);
        let newXp = state.xp + pageDelta;

        const isComplete =
          book.totalPages !== null && clampedPage === book.totalPages;

        let updatedBook: Book;
        if (isComplete) {
          newXp += 50;
          updatedBook = {
            ...book,
            currentPage: clampedPage,
            status: 'read' as ReadingStatus,
            finishedAt: new Date().toISOString(),
          };
        } else {
          updatedBook = { ...book, currentPage: clampedPage };
        }

        const newLevel = Math.floor(newXp / 100) + 1;

        set((s) => ({
          xp: newXp,
          level: newLevel,
          books: s.books.map((b) => (b.id === id ? updatedBook : b)),
        }));
      },

      finishBook: (id: string) => {
        set((state) => ({
          books: state.books.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: 'read' as ReadingStatus,
                  finishedAt: new Date().toISOString(),
                }
              : b
          ),
        }));
      },
    }),
    { name: 'bookshelf_books' }
  )
);
