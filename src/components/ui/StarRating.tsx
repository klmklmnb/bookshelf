import React from 'react';

export interface StarRatingProps {
  value: number | null;
  onChange: (n: number | null) => void;
  readOnly?: boolean;
}

export function StarRating({ value, onChange, readOnly = false }: StarRatingProps): JSX.Element {
  const handleClick = (n: number): void => {
    if (readOnly) return;
    // Toggle: clicking the same star clears the rating
    if (value === n) {
      onChange(null);
    } else {
      onChange(n);
    }
  };

  return (
    <div data-testid="star-rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => handleClick(n)}
          disabled={readOnly}
          aria-label={`Rate ${n} star${n !== 1 ? 's' : ''}`}
          className={`text-2xl focus:outline-none ${
            value !== null && n <= value
              ? 'text-brand-green'
              : 'text-gray-300'
          } ${readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110 transition-transform'}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
