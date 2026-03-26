import React from 'react';
import type { Book, ReadingStatus } from '../../types/book';
import { useBookStore } from '../../store/bookStore';
import { useStreak } from '../../hooks/useStreak';
import { ProgressBar } from '../ui/ProgressBar';

export interface BookDetailProps {
  bookId: string | null;
  onClose: () => void;
}

export function BookDetail({ bookId, onClose }: BookDetailProps): JSX.Element {
  const books = useBookStore((s) => s.books);
  const updateBook = useBookStore((s) => s.updateBook);
  const deleteBook = useBookStore((s) => s.deleteBook);
  const updateProgress = useBookStore((s) => s.updateProgress);
  const { recordActivity } = useStreak();

  const [showConfirm, setShowConfirm] = React.useState(false);
  const [pageInput, setPageInput] = React.useState('');

  const book: Book | undefined = bookId
    ? books.find((b) => b.id === bookId)
    : undefined;

  // Hidden placeholder when bookId is null
  if (!bookId) {
    return <div style={{ display: 'none' }} />;
  }

  if (!book) {
    return <div style={{ display: 'none' }} />;
  }

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newPage = parseInt(pageInput, 10);
    if (!isNaN(newPage)) {
      updateProgress(book.id, newPage);
      recordActivity();
      setPageInput('');
    }
  };

  const handleRatingClick = (n: number) => {
    if (book.rating === n) {
      updateBook(book.id, { rating: null });
    } else {
      updateBook(book.id, { rating: n });
    }
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateBook(book.id, { notes: e.target.value });
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateBook(book.id, { status: e.target.value as ReadingStatus });
  };

  const handleConfirmDelete = () => {
    deleteBook(book.id);
    onClose();
  };

  return (
    <div data-testid="book-detail">
      <h2>{book.title}</h2>
      <p>{book.author}</p>

      {/* Progress */}
      <ProgressBar current={book.currentPage} total={book.totalPages} />
      <form onSubmit={handlePageSubmit}>
        <input
          type="number"
          value={pageInput}
          onChange={(e) => setPageInput(e.target.value)}
          placeholder="Current page"
          data-testid="page-input"
        />
        <button type="submit" data-testid="page-submit">
          Update Page
        </button>
      </form>

      {/* Status */}
      <select
        value={book.status}
        onChange={handleStatusChange}
        data-testid="status-select"
      >
        <option value="want_to_read">Want to Read</option>
        <option value="reading">Reading</option>
        <option value="read">Read</option>
      </select>

      {/* Rating */}
      <div data-testid="rating-buttons">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => handleRatingClick(n)}
            data-testid={`rating-${n}`}
            aria-pressed={book.rating === n}
          >
            {n}
          </button>
        ))}
      </div>

      {/* Notes */}
      <textarea
        value={book.notes}
        onChange={handleNotesChange}
        data-testid="notes-textarea"
        placeholder="Add notes..."
      />

      {/* Delete */}
      <button onClick={() => setShowConfirm(true)} data-testid="delete-button">
        Delete
      </button>

      {showConfirm && (
        <div data-testid="confirm-dialog">
          <p>Are you sure you want to delete this book?</p>
          <button onClick={handleConfirmDelete} data-testid="confirm-delete">
            Confirm
          </button>
          <button onClick={() => setShowConfirm(false)} data-testid="cancel-delete">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
