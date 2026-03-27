import React from 'react';
import { useBookStore } from '../../store/bookStore';
import { useStreak } from '../../hooks/useStreak';

export function NavBar(): JSX.Element {
  const xp = useBookStore((s) => s.xp);
  const level = useBookStore((s) => s.level);
  const { streakCount } = useStreak();

  return (
    <nav className="bg-white shadow-sm px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-xl font-extrabold text-brand-green">Bookshelf</span>
      </div>
      <div className="flex items-center gap-4">
        <span data-testid="nav-xp" className="text-sm font-semibold text-gray-700">
          {xp} XP
        </span>
        <span data-testid="nav-level" className="text-sm font-semibold text-gray-700">
          Lv {level}
        </span>
        <span data-testid="nav-streak" className="text-sm font-semibold text-gray-700">
          {streakCount} 🔥
        </span>
      </div>
    </nav>
  );
}
