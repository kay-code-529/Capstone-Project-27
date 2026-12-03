import { useId } from 'react';
import { Star } from 'lucide-react';

const STARS = [1, 2, 3, 4, 5];
export const STAR_WORDS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

function formatRating(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * Read-only stars. Screen readers hear "4.5 out of 5 stars"; the stars are
 * drawn from the value, so half a star shows for .5 averages.
 */
export function StarRating({ value, size = 16, className = '' }) {
  const rating = Number(value);
  if (!Number.isFinite(rating) || rating <= 0) return null;
  const label = `${formatRating(rating)} out of 5 stars`;
  return (
    <span className={`stars ${className}`.trim()} role="img" aria-label={label} title={label}>
      {STARS.map((star) => {
        const fill = Math.max(0, Math.min(1, rating - (star - 1)));
        return (
          <span key={star} className="stars__star" style={{ width: size, height: size }}>
            <Star size={size} aria-hidden="true" className="stars__empty" />
            {fill > 0 && (
              <span className="stars__fill" style={{ width: `${fill * 100}%` }}>
                <Star size={size} aria-hidden="true" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/**
 * A star picker built from real radio buttons, so arrow keys, Tab and screen
 * readers work as they do for any radio group.
 */
export function StarInput({ value, onChange, legend = 'Your rating', error, disabled = false }) {
  const name = useId();
  const errorId = `${name}-error`;
  return (
    <fieldset className="star-input" aria-describedby={error ? errorId : undefined} disabled={disabled}>
      <legend>{legend}</legend>
      <div className="star-input__options">
        {STARS.map((star) => (
          <label key={star} className={`star-input__option${star <= value ? ' is-on' : ''}`}>
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              aria-label={`${star} star${star === 1 ? '' : 's'}, ${STAR_WORDS[star]}`}
            />
            <Star size={28} aria-hidden="true" />
          </label>
        ))}
        <span className="star-input__word" aria-hidden="true">{value ? STAR_WORDS[value] : 'Choose 1 to 5 stars'}</span>
      </div>
      {error && <p className="field__error" id={errorId} role="alert">{error}</p>}
    </fieldset>
  );
}
