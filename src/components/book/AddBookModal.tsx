import React from 'react';
import type { OpenLibraryResult } from '../../types/book';
import { useOpenLibrary } from '../../hooks/useOpenLibrary';
import { useBookStore } from '../../store/bookStore';
import { SearchResults } from './SearchResults';

export interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddBookModal({ isOpen, onClose }: AddBookModalProps): JSX.Element | null {
  const { results, loading, search } = useOpenLibrary();
  const addBook = useBookStore((s) => s.addBook);

  const [query, setQuery] = React.useState('');
  const [title, setTitle] = React.useState('');
  const [author, setAuthor] = React.useState('');
  const [coverUrl, setCoverUrl] = React.useState<string | null>(null);
  const [isbn, setIsbn] = React.useState<string | null>(null);
  const [titleError, setTitleError] = React.useState('');

  // 300ms debounced search via useEffect + setTimeout + clearTimeout cleanup
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) {
        void search(query);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const handleSelect = (result: OpenLibraryResult): void => {
    setTitle(result.title);
    setAuthor(result.author);
    setCoverUrl(result.coverUrl);
    setIsbn(result.isbn);
    setQuery('');
    setTitleError('');
  };

  const handleSave = (): void => {
    if (!title.trim()) {
      setTitleError('Title is required');
      return;
    }
    addBook({
      title: title.trim(),
      author: author.trim(),
      coverUrl,
      isbn,
      totalPages: null,
      currentPage: 0,
      status: 'want_to_read',
      rating: null,
      notes: '',
      finishedAt: null,
    });
    onClose();
  };

  const handleClose = (): void => {
    setQuery('');
    setTitle('');
    setAuthor('');
    setCoverUrl(null);
    setIsbn(null);
    setTitleError('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
      role="dialog"
      aria-modal="true"
    >
      <div
        data-testid="add-book-modal"
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 p-6"
      >
        <h2 className="text-xl font-bold text-gray-900 mb-4">Add a Book</h2>

        {/* Search input */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Search Open Library
          </label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="Search by title or author…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Search results */}
        {(results.length > 0 || loading) && (
          <div className="mb-4 border border-gray-200 rounded-lg overflow-hidden">
            <SearchResults results={results} loading={loading} onSelect={handleSelect} />
          </div>
        )}

        {/* Manual title entry */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green ${
              titleError ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Book title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (e.target.value.trim()) setTitleError('');
            }}
          />
          {titleError && (
            <p className="mt-1 text-sm text-red-500" role="alert">
              {titleError}
            </p>
          )}
        </div>

        {/* Manual author entry */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Author
          </label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green"
            placeholder="Author name"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            onClick={handleClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-white bg-brand-green hover:bg-brand-green-dark rounded-lg transition-colors"
            onClick={handleSave}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
