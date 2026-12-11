import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';
import { EmptyState, FieldError, Loader } from './UI';
import RatingStars from './RatingStars';

export default function ReviewSection({ targetType, targetId, onReviewChange }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [eligibility, setEligibility] = useState(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reviews', { params: { targetType, targetId, limit: 30 } });
      setReviews(data.data || []);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (targetType && targetId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, targetId]);

  useEffect(() => {
    if (!isAuthenticated || !targetType || !targetId) {
      setEligibility(null);
      return;
    }
    let cancelled = false;
    setEligibilityLoading(true);
    api
      .get('/reviews/eligibility', { params: { targetType, targetId } })
      .then(({ data }) => {
        if (!cancelled) setEligibility(data.data || null);
      })
      .catch(() => {
        if (!cancelled) setEligibility(null);
      })
      .finally(() => {
        if (!cancelled) setEligibilityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, targetType, targetId]);

  const ownReview = useMemo(
    () => reviews.find((review) => String(review.user?._id || review.user) === String(user?._id)),
    [reviews, user]
  );

  const resetForm = () => {
    setRating(5);
    setTitle('');
    setBody('');
    setVisitDate('');
    setEditing(null);
    setFieldErrors({});
  };

  const startEdit = (review) => {
    setEditing(review);
    setRating(review.rating);
    setTitle(review.title || '');
    setBody(review.body);
    setVisitDate(review.visitDate ? review.visitDate.slice(0, 10) : '');
    document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setError('');
    try {
      const payload = { targetType, targetId, rating, title, body, visitDate: visitDate || undefined };
      if (editing) await api.put(`/reviews/${editing._id}`, payload);
      else await api.post('/reviews', payload);
      showToast(editing ? 'Your review has been updated.' : 'Thank you — your review has been published.');
      resetForm();
      await load();
      onReviewChange?.();
    } catch (err) {
      const parsed = getApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (review) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    try {
      await api.delete(`/reviews/${review._id}`);
      showToast('Review deleted.');
      await load();
      onReviewChange?.();
    } catch (err) {
      setError(getApiError(err).message);
    }
  };

  return (
    <section className="review-section">
      <div className="review-heading">
        <div>
          <span className="kicker">Traveller notes</span>
          <h2>Reviews &amp; ratings</h2>
        </div>
        <span className="review-summary">
          <RatingStars value={reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0} count={reviews.length} />
        </span>
      </div>

      {loading ? (
        <Loader label="Reading the guest book…" />
      ) : reviews.length ? (
        <div className="review-list">
          {reviews.map((review) => (
            <article className="review-card" key={review._id}>
              <div className="review-card-head">
                <div>
                  <strong>{review.user?.name || 'Voyager traveller'}</strong>
                  <span className="muted"> · {formatDate(review.createdAt)}</span>
                </div>
                <RatingStars value={review.rating} showValue={false} />
              </div>
              {review.title && <h4>{review.title}</h4>}
              <p>{review.body}</p>
              {review.visitDate && <span className="muted small">Visited {formatDate(review.visitDate)}</span>}
              {String(review.user?._id || review.user) === String(user?._id) && (
                <div className="review-actions">
                  <button className="btn btn-text" type="button" onClick={() => startEdit(review)}>
                    Edit<span>→</span>
                  </button>
                  <button className="btn btn-text" type="button" onClick={() => remove(review)}>
                    Delete<span>→</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No notes yet">
          <p>Be the first traveller to leave a note about this experience.</p>
        </EmptyState>
      )}

      {!isAuthenticated ? (
        <div className="v-notice v-notice-info">
          <strong>Share your experience.</strong>
          <div>
            <Link to="/login">Log in</Link> or <Link to="/register">create an account</Link> to rate and
            review this experience.
          </div>
        </div>
      ) : eligibilityLoading ? (
        <Loader label="Checking your review eligibility…" />
      ) : eligibility && !eligibility.allowed ? (
        <div className="v-notice v-notice-info">
          <strong>Reviews unlock automatically.</strong>
          <div>{eligibility.reason}</div>
        </div>
      ) : ownReview && !editing ? (
        <p className="muted">You have already reviewed this experience. Use Edit above to update your note.</p>
      ) : (
        <form className="review-form" id="review-form" onSubmit={submit}>
          <h3>{editing ? 'Edit your review' : 'Write a review'}</h3>
          <div className="form-group">
            <label>Your rating</label>
            <div className="rating-input">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={star <= rating ? 'active' : ''}
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                >
                  ★
                </button>
              ))}
              <span className="muted small">{rating} / 5</span>
            </div>
            <FieldError>{fieldErrors.rating}</FieldError>
          </div>
          <div className="form-group">
            <label htmlFor="review-title">Title</label>
            <input
              id="review-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A quiet morning in the garden"
              maxLength={140}
            />
          </div>
          <div className="form-group">
            <label htmlFor="review-body">Your note</label>
            <textarea
              id="review-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={4}
              placeholder="What did you notice? What would you tell another solo traveller?"
              required
            />
            <FieldError>{fieldErrors.body}</FieldError>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="review-visit">Date visited (optional)</label>
              <input
                id="review-visit"
                type="date"
                value={visitDate}
                onChange={(event) => setVisitDate(event.target.value)}
                max={new Date().toISOString().slice(0, 10)}
              />
            </div>
            <div className="form-actions-align">
              {editing && (
                <button type="button" className="btn btn-text" onClick={resetForm}>
                  Cancel edit<span>→</span>
                </button>
              )}
              <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? 'Saving…' : editing ? 'Update Review' : 'Publish Review'}
                {!submitting && <span>→</span>}
              </button>
            </div>
          </div>
          {error && <div className="v-error-inline">{error}</div>}
        </form>
      )}
    </section>
  );
}
