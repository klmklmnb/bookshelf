export type ReadingStatus = 'want_to_read' | 'reading' | 'read';

export interface Book {
  id: string;                  // UUID v4
  title: string;
  author: string;
  coverUrl: string | null;     // Open Library CDN URL or null
  isbn: string | null;
  totalPages: number | null;   // null = unknown; disables page-based XP capping
  currentPage: number;         // 0-indexed, always >= 0
  status: ReadingStatus;
  rating: number | null;       // 1–5 stars; null = unrated; 0 is not valid
  notes: string;               // freeform; empty string = no notes
  addedAt: string;             // ISO 8601 UTC string, e.g. "2024-03-15T10:23:00.000Z"
  finishedAt: string | null;   // ISO 8601 UTC string; null until status becomes 'read'
}

export interface StreakState {
  streakCount: number;         // consecutive calendar days of activity
  lastActiveDate: string;      // YYYY-MM-DD in local timezone (en-CA locale)
}

export interface OpenLibraryDoc {
  title: string;
  author_name: string[] | null;
  cover_i: number | null;
  isbn: string[] | null;
}

export interface OpenLibraryResponse {
  docs: OpenLibraryDoc[];
  numFound: number;
}

export interface OpenLibraryResult {
  title: string;
  author: string;
  coverUrl: string | null;
  isbn: string | null;
}
