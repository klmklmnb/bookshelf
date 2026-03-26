import React from 'react';
import { useBookStore } from '../../store/bookStore';
import { useStreak } from '../../hooks/useStreak';

interface StatTileProps {
  label: string;
  value: string | number;
  testId: string;
}

function StatTile({ label, value, testId }: StatTileProps): JSX.Element {
  return (
    <div
      data-testid={testId}
      className="flex flex-col items-center justify-center bg-white rounded-xl shadow-sm px-6 py-4 min-w-[80px]"
    >
      <span className="text-2xl font-extrabold text-brand-green">{value}</span>
      <span className="text-xs text-gray-500 mt-1">{label}</span>
    </div>
  );
}

export function StatsRow(): JSX.Element {
  const books = useBookStore((s) => s.books);
  const xp = useBookStore((s) => s.xp);
  const level = useBookStore((s) => s.level);
  const { streakCount } = useStreak();

  const totalBooks = books.length;

  return (
    <div
      data-testid="stats-row"
      className="flex gap-4 overflow-x-auto py-4 px-2"
    >
      <StatTile label="Books" value={totalBooks} testId="stat-total-books" />
      <StatTile label="XP" value={xp} testId="stat-xp" />
      <StatTile label="Level" value={level} testId="stat-level" />
      <StatTile label="Streak" value={`${streakCount}🔥`} testId="stat-streak" />
    </div>
  );
}
