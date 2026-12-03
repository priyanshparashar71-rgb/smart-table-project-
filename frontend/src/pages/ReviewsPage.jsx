import { useCallback, useEffect, useState } from 'react';
import { MessageSquareHeart, Star, Loader2 } from 'lucide-react';
import { createReview, getReviews } from '../services/reviewService';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StarRating from '../components/StarRating';
import EmptyState from '../components/EmptyState';
import { formatDateTime, getErrorMessage } from '../utils/formatters';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    customerName: '',
    tableNumber: '',
    rating: 5,
    comment: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getReviews();
      setReviews(res.data || []);
      setStats(
        res.stats || {
          averageRating: 0,
          totalReviews: 0,
          distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load reviews.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName.trim(),
        rating: form.rating,
        comment: form.comment.trim(),
      };
      if (form.tableNumber) {
        payload.tableNumber = Number(form.tableNumber);
      }

      await createReview(payload);
      showToast('Thank you! Your review has been saved.', 'success');
      setForm({ customerName: '', tableNumber: '', rating: 5, comment: '' });
      await loadReviews();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to submit review.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-serif text-espresso-900">
          Reviews & Ratings
        </h1>
        <p className="text-sm text-espresso-600 mt-1">
          Verified customer feedback stored in MongoDB
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Rating Summary + Submit Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-4xl font-bold text-espresso-900">{stats.averageRating}</p>
                <div className="mt-1">
                  <StarRating value={Math.round(stats.averageRating)} size="sm" readOnly />
                </div>
                <p className="text-xs text-espresso-600 mt-1">
                  Based on {stats.totalReviews} {stats.totalReviews === 1 ? 'review' : 'reviews'}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gold-50 border border-gold-200 text-gold-500 flex items-center justify-center">
                <Star className="w-6 h-6 fill-gold-400" />
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-cream-200">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.distribution?.[star] || 0;
                const pct = stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2.5 text-xs">
                    <span className="w-8 font-semibold text-espresso-800">{star} ★</span>
                    <div className="flex-1 h-2 bg-cream-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-espresso-600">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Submit Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-cream-50 rounded-2xl border border-cream-300 p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-lg font-bold font-serif text-espresso-900">Write a Review</h2>

            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1.5">Rating</label>
              <StarRating
                value={form.rating}
                onChange={(r) => setForm((p) => ({ ...p, rating: r }))}
                size="lg"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-espresso-800 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.customerName}
                  onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                  placeholder="e.g. Priyansh Parashar"
                  className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-espresso-800 mb-1">
                  Table # (Optional)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.tableNumber}
                  onChange={(e) => setForm((p) => ({ ...p, tableNumber: e.target.value }))}
                  placeholder="e.g. 2"
                  className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">Feedback</label>
              <textarea
                rows={3}
                required
                minLength={3}
                value={form.comment}
                onChange={(e) => setForm((p) => ({ ...p, comment: e.target.value }))}
                placeholder="Tell us about the food, QR ordering, and hospitality..."
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <span>Submit Review</span>
              )}
            </button>
          </form>
        </div>

        {/* Reviews List */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <LoadingSpinner label="Loading customer reviews..." />
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          ) : !reviews.length ? (
            <EmptyState
              icon={MessageSquareHeart}
              title="No reviews yet"
              description="Be the first guest to share your experience!"
            />
          ) : (
            reviews.map((rev) => (
              <div
                key={rev._id}
                className="bg-cream-50 rounded-2xl border border-cream-300 p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-espresso-900 text-gold-300 text-sm font-bold flex items-center justify-center">
                      {rev.customerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-espresso-900">{rev.customerName}</p>
                      <p className="text-xs text-espresso-500">
                        {formatDateTime(rev.createdAt)}
                        {rev.tableNumber ? ` • Table #${rev.tableNumber}` : ''}
                      </p>
                    </div>
                  </div>
                  <StarRating value={rev.rating} size="sm" readOnly />
                </div>
                <p className="text-sm text-espresso-800 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ReviewsPage;
