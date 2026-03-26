import React from 'react';
import type { OpenLibraryResult } from '../../types/book';

export interface SearchResultsProps {
  results: OpenLibraryResult[];
  loading: boolean;
  onSelect: (r: OpenLibraryResult) => void;
}

export function SearchResults({
  results,
  loading,
  onSelect,
}: SearchResultsProps): JSX.Element {
  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-green" />
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center text-gray-500 py-4">
        No results found. Try a different search.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
      {results.map((result, index) => (
        <li
          key={`${result.isbn ?? result.title}-${index}`}
          data-testid="search-result-item"
          className="px-3 py-2 hover:bg-gray-50 cursor-pointer"
          onClick={() => onSelect(result)}
        >
          <div className="font-medium text-gray-900">{result.title}</div>
          <div className="text-sm text-gray-500">{result.author}</div>
        </li>
      ))}
    </ul>
  );
}
