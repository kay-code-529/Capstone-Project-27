import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOwnReview, useSubmitReview } from '../../features/properties/usePropertyReview.js';
import { useAuth } from '../../state/AuthProvider.jsx';
import ActionError from '../ui/ActionError.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Field from '../ui/Field.jsx';
import { StarInput, StarRating } from '../ui/StarRating.jsx';

const BODY_MIN = 10;
const BODY_MAX = 600;

function toFeedback(property) {
  if (Array.isArray(property.feedback) && property.feedback.length > 0) {
    return property.feedback.map((item) => ({ ...item, rating: Number(item.rating) || null }));
  }
  return (property.reviews ?? []).map((review) => ({
    id: review.id,
    author: review.authorLabel || 'RentSafe renter',
    quote: review.body,
    rating: Number(review.rating) || null,
    isSample: Boolean(review.isSample),
  }));
}

function RatingSummary({ summary }) {
  if (!summary?.count) {
    return <p className="rating-summary form-note">No star ratings yet.</p>;
  }
  return (
    <p className="rating-summary">
      <strong className="rating-summary__value">{summary.average.toFixed(1)}</strong>
      <StarRating value={summary.average} size={18} />
      <span className="rating-summary__count">
        from {summary.count} renter rating{summary.count === 1 ? '' : 's'}
      </span>
    </p>
  );
}

function RateForm({ property }) {
  const own = useOwnReview(property.id);
  const submit = useSubmitReview(property.id);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState({});
  const [wasUpdate, setWasUpdate] = useState(false);
  const existing = own.data?.review;

  // Fill the form with the renter's earlier rating, so changing it is easy.
  useEffect(() => {
    if (existing) {
      setRating(existing.rating ?? 0);
      setBody(existing.body ?? '');
    }
  }, [existing]);

  if (own.isPending) return <p className="form-note">Checking whether you can rate this home…</p>;
  if (own.isError) return <ActionError error={own.error} />;
  if (!own.data?.eligible) {
    return (
      <p className="form-note rate-home__locked">
        You can rate this home after you send a viewing request for it, so ratings come from renters who asked to see it.
      </p>
    );
  }

  const onSubmit = (event) => {
    event.preventDefault();
    const text = body.trim();
    const next = {};
    if (!rating) next.rating = 'Choose from 1 to 5 stars.';
    if (text.length < BODY_MIN) next.body = `Write at least ${BODY_MIN} characters about what you found.`;
    setErrors(next);
    if (Object.keys(next).length) return;
    setWasUpdate(Boolean(existing));
    submit.mutate({ rating, body: text });
  };

  return (
    <form className="rate-home stack" onSubmit={onSubmit} noValidate aria-labelledby="rate-home-title">
      <h3 id="rate-home-title">{existing ? 'Update your rating' : 'Rate this home'}</h3>
      <StarInput
        value={rating}
        onChange={(value) => { setRating(value); submit.reset(); }}
        error={errors.rating}
        disabled={submit.isPending}
      />
      <Field
        label="What did you find?"
        htmlFor="rate-home-body"
        hint={`${BODY_MIN} to ${BODY_MAX} characters. Shown with your first name and last initial. Do not include phone numbers or ID numbers.`}
        error={errors.body}
      >
        <textarea
          id="rate-home-body"
          maxLength={BODY_MAX}
          value={body}
          onChange={(event) => { setBody(event.target.value); submit.reset(); }}
        />
      </Field>
      <ActionError error={submit.error} />
      {submit.isSuccess && (
        <p className="rate-home__done" role="status">
          {wasUpdate ? 'Your rating is updated.' : 'Thank you. Your rating is now shown on this listing.'}
        </p>
      )}
      <div>
        <Button type="submit" loading={submit.isPending}>
          {existing ? 'Update rating' : 'Submit rating'}
        </Button>
      </div>
      {existing && <p className="form-note">You can rate each home once; submitting again replaces your earlier rating.</p>}
    </form>
  );
}

/** Renter feedback with star ratings, and a form for renters who asked to view the home. */
export default function PropertyFeedback({ property }) {
  const { user, status } = useAuth();
  const feedback = toFeedback(property);
  const role = String(user?.role ?? '').toLowerCase();

  return (
    <Card as="section" className="detail-section" aria-labelledby="feedback-title">
      <h2 id="feedback-title">TENANT VERIFICATION FEEDBACK</h2>
      <RatingSummary summary={property.ratingSummary} />

      {feedback.length > 0 ? (
        <ul className="feedback-list">
          {feedback.map((item, index) => (
            <li key={item.id ?? `${item.author}-${index}`}>
              <span className="feedback-list__meta">
                {item.rating ? <StarRating value={item.rating} size={14} /> : <span>No star rating</span>}
                {item.isSample && <span className="feedback-list__sample">Sample quote</span>}
              </span>
              <blockquote>“{String(item.quote).replace(/^[“"]|[”"]$/g, '')}”</blockquote>
              <span>— {item.author}, renter</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="form-note">No renter feedback yet.</p>
      )}

      <div className="rate-home__area">
        {role === 'renter' && <RateForm property={property} />}
        {status === 'anonymous' && (
          <p className="form-note">
            <Link to="/login" state={{ from: `/property/${property.id}` }}>Sign in as a renter</Link> to rate this home after you request a viewing.
          </p>
        )}
      </div>
    </Card>
  );
}
