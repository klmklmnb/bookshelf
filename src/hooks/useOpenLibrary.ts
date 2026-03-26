import React from 'react';
import type {
  OpenLibraryDoc,
  OpenLibraryResponse,
  OpenLibraryResult,
} from '../types/book';

// API endpoint — must appear verbatim (AC-21)
const BASE_URL = 'https://openlibrary.org/search.json';

function mapDoc(doc: OpenLibraryDoc): OpenLibraryResult {
  return {
    title: doc.title,
    author: doc.author_name?.[0] ?? 'Unknown Author',
    coverUrl:
      doc.cover_i != null
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
        : null,
    isbn: doc.isbn?.[0] ?? null,
  };
}

export function useOpenLibrary(): {
  results: OpenLibraryResult[];
  loading: boolean;
  search: (query: string) => Promise<void>;
} {
  const [results, setResults] = React.useState<OpenLibraryResult[]>([]);
  const [loading, setLoading] = React.useState(false);

  const search = React.useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const url = `${BASE_URL}?q=${encodeURIComponent(query)}&limit=10`;
      const res = await fetch(url);
      const data: OpenLibraryResponse = await res.json();
      setResults(data.docs.map(mapDoc));
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { results, loading, search };
}
