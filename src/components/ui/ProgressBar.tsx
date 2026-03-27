import React from 'react';

export interface ProgressBarProps {
  current: number;
  total: number | null;
}

export function ProgressBar({ current, total }: ProgressBarProps): JSX.Element {
  const isIndeterminate = total === null || total === 0;

  return (
    <div
      data-testid="progress-bar"
      className="w-full bg-gray-200 rounded-full h-2 overflow-hidden"
    >
      {isIndeterminate ? (
        <div className="bg-brand-green h-2 w-full animate-pulse" />
      ) : (
        <div
          className="bg-brand-green h-2 transition-all duration-300"
          style={{
            width: `${Math.min((current / total) * 100, 100)}%`,
          }}
        />
      )}
    </div>
  );
}
