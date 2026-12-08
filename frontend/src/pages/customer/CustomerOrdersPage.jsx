import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  RefreshCw,
  Search,
  Star,
  ClipboardList,
  Loader2,
} from 'lucide-react';
import { trackOrder } from '../../services/orderService';
import { getCustomerOrders } from '../../services/customerService';
import { createReview } from '../../services/reviewService';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import usePolling from '../../hooks/usePolling';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import StarRating from '../../components/StarRating';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters';

const ORDER_STEPS = ['Pending', 'Accepted', 'Preparing', 'Ready', 'Served'];

const CustomerOrdersPage = () => {
  const [searchParams] = useSearchParams();
  const { customerUser } = useAuth();
  const { lastOrderNumber, setLastOrderNumber } = useCart();
  const { showToast } = useToast();

  const initialTrack = searchParams.get('track') || lastOrderNumber || '';
  const [trackInput, setTrackInput] = useState(initialTrack);
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loadingTracked, setLoadingTracked] = useState(Boolean(initialTrack));
  const [trackError, setTrackError] = useState('');

  const [pastOrders, setPastOrders] = useState([]);
  const [loadingPast, setLoadingPast] = useState(Boolean(customerUser));

  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    customerName: customerUser?.name || '',
    rating: 5,
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchTracked = useCallback(async (orderNum) => {
    const cleaned = (orderNum || '').trim();
    if (!cleaned) {
      setTrackedOrder(null);
      setLoadingTracked(false);
      return;
    }
    setTrackError('');
    try {
      const res = await trackOrder(cleaned);
      setTrackedOrder(res.data);
      setLastOrderNumber(res.data.orderNumber);
    } catch (err) {
      setTrackedOrder(null);
      setTrackError(getErrorMessage(err, 'Order not found.'));
    } finally {
      setLoadingTracked(false);
    }
  }, [setLastOrderNumber]);

  useEffect(() => {
    if (initialTrack) {
      fetchTracked(initialTrack);
    }
  }, [initialTrack, fetchTracked]);

  // Poll live order status every 5 seconds while active
  const shouldPoll =
    Boolean(trackedOrder?.orderNumber) &&
    trackedOrder.status !== 'Served' &&
    trackedOrder.status !== 'Cancelled';

  usePolling(() => {
    if (trackedOrder?.orderNumber) {
      fetchTracked(trackedOrder.orderNumber);
    }
  }, 5000, shouldPoll);

  const loadCustomerOrders = useCallback(async () => {
    if (!customerUser) {
      setPastOrders([]);
      setLoadingPast(false);
      return;
    }
    setLoadingPast(true);
    try {
      const res = await getCustomerOrders();
      setPastOrders(res.data || []);
    } catch {
      // Non-blocking
    } finally {
      setLoadingPast(false);
    }
  }, [customerUser]);

  useEffect(() => {
    loadCustomerOrders();
  }, [loadCustomerOrders]);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    setLoadingTracked(true);
    fetchTracked(trackInput.trim());
  };

  const openReviewModal = (order) => {
    setReviewOrder(order);
    setReviewForm({
      customerName: customerUser?.name || order.customerName || '',
      rating: 5,
      comment: '',
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await createReview({
        customerName: reviewForm.customerName.trim(),
        rating: reviewForm.rating,
        comment: reviewForm.comment.trim(),
        tableNumber: reviewOrder?.tableNumber,
        orderNumber: reviewOrder?.orderNumber || '',
      });
      showToast('Thank you! Your review has been saved.', 'success');
      setReviewOrder(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to submit review.'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeStepIndex = trackedOrder ? ORDER_STEPS.indexOf(trackedOrder.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            Order Tracking & History
          </h1>
          <p className="text-sm text-espresso-600">
            Watch live kitchen updates or review your previous orders
          </p>
        </div>

        <form onSubmit={handleTrackSubmit} className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-espresso-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              placeholder="Track ORD-..."
              className="pl-9 pr-3 py-2 rounded-xl border border-cream-300 bg-cream-50 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-espresso-900 text-gold-200 text-xs font-semibold"
          >
            Track
          </button>
        </form>
      </div>

      {/* Live Tracked Order Card */}
      {loadingTracked ? (
        <LoadingSpinner label="Checking live order status..." />
      ) : trackError ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {trackError}
        </div>
      ) : (
        trackedOrder && (
          <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gold-700">
                    Active Tracked Order
                  </p>
                  <h2 className="text-lg font-bold font-serif text-espresso-900">
                    {trackedOrder.orderNumber}
                  </h2>
                  <p className="text-xs text-espresso-500">
                    Table #{trackedOrder.tableNumber} • {formatDateTime(trackedOrder.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={trackedOrder.status} />
                <button
                  type="button"
                  onClick={() => fetchTracked(trackedOrder.orderNumber)}
                  className="p-1.5 rounded-lg border border-cream-300 bg-white text-espresso-600 hover:bg-cream-200"
                  title="Refresh status"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {trackedOrder.status !== 'Cancelled' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-espresso-600">
                  <span>Live Kitchen Progress</span>
                  <span className="inline-flex items-center gap-1 text-gold-700 font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    Auto-updating
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {ORDER_STEPS.map((step, idx) => {
                    const done = idx <= activeStepIndex;
                    return (
                      <div key={step} className="space-y-1.5 text-center min-w-0">
                        <div
                          className={`h-2 rounded-full ${
                            done ? 'bg-gold-500' : 'bg-cream-300'
                          }`}
                        />
                        <span
                          className={`block text-[10px] sm:text-[11px] font-semibold truncate ${
                            done ? 'text-espresso-900' : 'text-espresso-500'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="divide-y divide-cream-200 border border-cream-300 rounded-xl overflow-hidden">
              {trackedOrder.items.map((item, idx) => (
                <div
                  key={`${item.menuItem}-${idx}`}
                  className="px-4 py-2.5 flex items-center justify-between text-sm bg-white"
                >
                  <span className="text-espresso-900 font-medium">
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-semibold text-espresso-900">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}
              <div className="px-4 py-3 bg-cream-100 flex items-center justify-between font-bold">
                <span>Total</span>
                <span className="text-gold-700">{formatCurrency(trackedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/customer/menu"
                className="px-4 py-2 rounded-xl bg-espresso-900 text-cream-50 text-xs font-semibold"
              >
                Order More Items
              </Link>
              <button
                type="button"
                onClick={() => openReviewModal(trackedOrder)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-50 border border-gold-300 text-gold-700 text-xs font-semibold"
              >
                <Star className="w-3.5 h-3.5 fill-gold-400 text-gold-500" />
                <span>Rate & Review</span>
              </button>
            </div>
          </div>
        )
      )}

      {/* Logged-in Customer Past Orders */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold font-serif text-espresso-900">
          Your Account Order History
        </h2>

        {!customerUser ? (
          <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-espresso-900">
                Sign in to view all your previous orders
              </p>
              <p className="text-xs text-espresso-600 mt-0.5">
                Orders placed while signed in are automatically saved to your customer account.
              </p>
            </div>
            <Link
              to="/customer/login"
              className="px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-semibold self-start sm:self-auto"
            >
              Customer Sign In
            </Link>
          </div>
        ) : loadingPast ? (
          <LoadingSpinner label="Loading your previous orders..." />
        ) : !pastOrders.length ? (
          <EmptyState
            icon={ClipboardList}
            title="No orders placed with this account yet"
            description="Orders placed while signed in will appear here."
          />
        ) : (
          <div className="space-y-3">
            {pastOrders.map((ord) => (
              <div
                key={ord._id}
                className="bg-cream-50 rounded-2xl border border-cream-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-espresso-900">{ord.orderNumber}</span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="text-xs text-espresso-500 mt-1">
                    Table #{ord.tableNumber} • {formatDateTime(ord.createdAt)} •{' '}
                    {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 self-end sm:self-auto">
                  <span className="text-base font-bold text-gold-700">
                    {formatCurrency(ord.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTrackInput(ord.orderNumber);
                      fetchTracked(ord.orderNumber);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border border-cream-300 hover:bg-cream-200 text-xs font-semibold text-espresso-800"
                  >
                    Track
                  </button>
                  <button
                    type="button"
                    onClick={() => openReviewModal(ord)}
                    className="px-3 py-1.5 rounded-xl bg-gold-50 border border-gold-300 text-xs font-semibold text-gold-700"
                  >
                    Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title="Submit Review & Rating"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1.5">
              Your Rating
            </label>
            <StarRating
              value={reviewForm.rating}
              onChange={(r) => setReviewForm((p) => ({ ...p, rating: r }))}
              size="lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Your Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={reviewForm.customerName}
              onChange={(e) => setReviewForm((p) => ({ ...p, customerName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Feedback</label>
            <textarea
              rows={3}
              required
              minLength={3}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
              placeholder="How was your dining experience?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          <button
            type="submit"
            disabled={submittingReview}
            className="w-full py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {submittingReview && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Publish Review</span>
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default CustomerOrdersPage;
