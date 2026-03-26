import React from 'react';
import type { Book, ReadingStatus } from '../../types/book';

export interface BookCardProps {
  book: Book;
  onClick: (id: string) => void;
}

function BookCard({ book, onClick }: BookCardProps): JSX.Element {
  return (
    <button
      data-testid={`book-card-${book.id}`}
      onClick={() => onClick(book.id)}
      className="flex-shrink-0 w-32 text-left rounded-lg border border-gray-200 p-2 hover:shadow-md transition-shadow"
    >
      {book.coverUrl ? (
        <img
          src={book.coverUrl}
          alt={book.title}
          className="w-full h-44 object-cover rounded mb-1"
        />
      ) : (
        <div className="w-full h-44 bg-gray-100 rounded mb-1 flex items-center justify-center text-xs text-gray-400">
          No cover
        </div>
      )}
      <p className="text-xs font-semibold truncate">{book.title}</p>
      <p className="text-xs text-gray-500 truncate">{book.author}</p>
    </button>
  );
}

export interface ShelfSectionProps {
  status: ReadingStatus;
  label: string;
  books: Book[];
  onBookClick: (id: string) => void;
  onAddBook: () => void;
}

export function ShelfSection({
  status,
  label,
  books,
  onBookClick,
  onAddBook,
}: ShelfSectionProps): JSX.Element {
  return (
    <section data-testid={`shelf-${status}`} className="mb-8">
      <h2 className="text-lg font-bold mb-3 text-gray-800">{label}</h2>
      {books.length === 0 ? (
        <div className="flex items-center gap-3 py-4 px-2">
          <p className="text-gray-400 text-sm">No books here yet.</p>
          <button
            data-testid={`add-book-cta-${status}`}
            onClick={onAddBook}
            className="text-sm text-brand-green font-semibold hover:underline"
          >
            + Add a book
          </button>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {books.map((book) => (
            <BookCard key={book.id} book={book} onClick={onBookClick} />
          ))}
        </div>
      )}
    </section>
  );
}
