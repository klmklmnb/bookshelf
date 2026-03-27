import React from 'react';
import { useBookStore } from '../../store/bookStore';
import { NavBar } from '../layout/NavBar';
import { StatsRow } from '../layout/StatsRow';
import { ShelfSection } from '../layout/ShelfSection';
import { AddBookModal } from '../book/AddBookModal';
import { BookDetail } from '../book/BookDetail';
import type { ReadingStatus } from '../../types/book';

export function Dashboard(): JSX.Element {
  const books = useBookStore((s) => s.books);

  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [detailBookId, setDetailBookId] = React.useState<string | null>(null);

  const wantToRead = books.filter((b) => b.status === 'want_to_read' as ReadingStatus);
  const reading = books.filter((b) => b.status === 'reading' as ReadingStatus);
  const read = books.filter((b) => b.status === 'read' as ReadingStatus);

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-extrabold text-gray-900">My Books</h1>
          <button
            data-testid="add-book-button"
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-brand-green text-white font-semibold rounded-lg hover:opacity-90 transition-opacity"
          >
            + Add Book
          </button>
        </div>
        <StatsRow />
        <ShelfSection
          status="want_to_read"
          label="Want to Read"
          books={wantToRead}
          onBookClick={setDetailBookId}
          onAddBook={() => setIsAddModalOpen(true)}
        />
        <ShelfSection
          status="reading"
          label="Reading"
          books={reading}
          onBookClick={setDetailBookId}
          onAddBook={() => setIsAddModalOpen(true)}
        />
        <ShelfSection
          status="read"
          label="Read"
          books={read}
          onBookClick={setDetailBookId}
          onAddBook={() => setIsAddModalOpen(true)}
        />
        <AddBookModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
        <BookDetail
          bookId={detailBookId}
          onClose={() => setDetailBookId(null)}
        />
      </main>
    </div>
  );
}
