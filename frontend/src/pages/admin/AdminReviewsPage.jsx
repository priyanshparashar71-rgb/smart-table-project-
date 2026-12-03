import { useCallback, useEffect, useState } from 'react';
import { MessageSquareHeart, Star, RefreshCw } from 'lucide-react';
import { getReviews } from '../../services/reviewService';
import LoadingSpinner from '../../components/LoadingSpinner';
import StarRating from '../../components/StarRating';
import EmptyState from '../../components/EmptyState';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

const AdminReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [ratingFilter, setRatingFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (ratingFilter) params.rating = ratingFilter;
      const res = await getReviews(params);
      setReviews(res.data || []);
      if (res.stats) setStats(res.stats);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load reviews.'));
    } finally {
      setLoading(false);
    }
  }, [ratingFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Customer Reviews</h1>
          <p className="text-sm text-espresso-600">
            Monitor dining satisfaction and guest feedback across all tables
          </p>
        </div>

        <button
          type="button"
          onClick={loadReviews}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 text-sm font-semibold text-espresso-800 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4 text-gold-600" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-espresso-600">Average Rating</p>
            <p className="text-3xl font-bold text-espresso-900 mt-1">{stats.averageRating} / 5</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-gold-50 border border-gold-200 text-gold-500 flex items-center justify-center">
            <Star className="w-6 h-6 fill-gold-400" />
          </div>
        </div>

        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-espresso-600">Total Reviews</p>
          <p className="text-3xl font-bold text-espresso-900 mt-1">{stats.totalReviews}</p>
        </div>

        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-espresso-600">5-Star Reviews</p>
          <p className="text-3xl font-bold text-gold-700 mt-1">
            {stats.distribution?.[5] || 0}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['', '5', '4', '3', '2', '1'].map((val) => (
          <button
            key={val || 'all'}
            type="button"
            onClick={() => setRatingFilter(val)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              ratingFilter === val
                ? 'bg-espresso-900 text-gold-200 border border-gold-500/40'
                : 'bg-cream-50 border border-cream-300 text-espresso-700 hover:bg-cream-200'
            }`}
          >
            {val ? `${val} Stars` : 'All Ratings'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading guest feedback..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : !reviews.length ? (
        <EmptyState
          icon={MessageSquareHeart}
          title="No reviews found"
          description="No customer reviews match the selected rating filter."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="bg-cream-50 rounded-2xl border border-cream-300 p-5 space-y-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-espresso-900">{rev.customerName}</p>
                  <p className="text-xs text-espresso-500">
                    {formatDateTime(rev.createdAt)}
                    {rev.tableNumber ? ` • Table #${rev.tableNumber}` : ''}
                    {rev.orderNumber ? ` • ${rev.orderNumber}` : ''}
                  </p>
                </div>
                <StarRating value={rev.rating} size="sm" readOnly />
              </div>
              <p className="text-sm text-espresso-800 leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReviewsPage;
