import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, useParams, useNavigate, Link } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  QrCode,
  Star,
  Loader2,
  UtensilsCrossed,
  RefreshCw,
} from 'lucide-react';
import { verifyTable } from '../services/tableService';
import { getMenuItems } from '../services/menuService';
import { placeOrder, trackOrder } from '../services/orderService';
import { createReview } from '../services/reviewService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import usePolling from '../hooks/usePolling';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import FoodImage from '../components/FoodImage';
import StarRating from '../components/StarRating';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDateTime, getErrorMessage } from '../utils/formatters';

const CATEGORIES = [
  'All',
  'Starters',
  'Main Course',
  'Rice',
  'Breads',
  'Desserts',
  'Beverages',
];

const ORDER_STEPS = ['Pending', 'Accepted', 'Preparing', 'Ready', 'Served'];

const CustomerMenuPage = () => {
  const [searchParams] = useSearchParams();
  const { tableId: paramTableId } = useParams();
  const navigate = useNavigate();

  const rawTableId = searchParams.get('tableId') || paramTableId || '';

  const [table, setTable] = useState(null);
  const [tableError, setTableError] = useState('');
  const [loadingTable, setLoadingTable] = useState(true);
  const [manualTableInput, setManualTableInput] = useState('1');

  const [menuItems, setMenuItems] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    customerName: '',
    rating: 5,
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const { items, addItem, updateQuantity, removeItem, clearCart, totalItems, totalAmount } =
    useCart();
  const { showToast } = useToast();

  // Verify scanned table ID against MongoDB
  useEffect(() => {
    let active = true;
    const checkTable = async () => {
      if (!rawTableId) {
        setTable(null);
        setTableError('No table number detected. Please enter your table number or scan a table QR code.');
        setLoadingTable(false);
        return;
      }

      setLoadingTable(true);
      setTableError('');
      try {
        const res = await verifyTable(rawTableId);
        if (active) {
          setTable(res.data);
        }
      } catch (err) {
        if (active) {
          setTable(null);
          setTableError(getErrorMessage(err, `Table "${rawTableId}" could not be verified.`));
        }
      } finally {
        if (active) setLoadingTable(false);
      }
    };

    checkTable();
    return () => {
      active = false;
    };
  }, [rawTableId]);

  // Fetch menu items
  const loadMenu = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError('');
    try {
      const params = {};
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (vegOnly) params.veg = 'true';
      const res = await getMenuItems(params);
      setMenuItems(res.data || []);
    } catch (err) {
      setMenuError(getErrorMessage(err, 'Failed to load menu items.'));
    } finally {
      setLoadingMenu(false);
    }
  }, [selectedCategory, searchQuery, vegOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMenu();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadMenu]);

  // Poll live order status when an order is confirmed and not terminal
  const refreshTrackedOrder = useCallback(async () => {
    if (!confirmedOrder?.orderNumber) return;
    try {
      const res = await trackOrder(confirmedOrder.orderNumber);
      setConfirmedOrder(res.data);
    } catch {
      // Ignore transient polling error
    }
  }, [confirmedOrder?.orderNumber]);

  const shouldPollOrder =
    Boolean(confirmedOrder?.orderNumber) &&
    confirmedOrder.status !== 'Served' &&
    confirmedOrder.status !== 'Cancelled';

  usePolling(refreshTrackedOrder, 5000, shouldPollOrder);

  const getItemQty = (id) => {
    const found = items.find((i) => i._id === id);
    return found ? found.quantity : 0;
  };

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    if (!table || !items.length) return;

    setPlacingOrder(true);
    try {
      const payload = {
        tableId: table.tableNumber,
        customerName: customerName.trim() || 'Guest',
        customerNote: customerNote.trim(),
        items: items.map((item) => ({
          menuItemId: item._id,
          quantity: item.quantity,
        })),
      };

      const res = await placeOrder(payload);
      setConfirmedOrder(res.data);
      setReviewForm((prev) => ({
        ...prev,
        customerName: customerName.trim() || '',
      }));
      clearCart();
      setCartModalOpen(false);
      setCustomerNote('');
      showToast(`Order ${res.data.orderNumber} sent to the kitchen!`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to place order.'), 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await createReview({
        customerName: reviewForm.customerName.trim(),
        rating: reviewForm.rating,
        comment: reviewForm.comment.trim(),
        tableNumber: table?.tableNumber || confirmedOrder?.tableNumber,
        orderNumber: confirmedOrder?.orderNumber || '',
      });
      showToast('Thank you! Your review has been published.', 'success');
      setReviewSubmitted(true);
      setReviewOpen(false);
      setReviewForm({ customerName: '', rating: 5, comment: '' });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not submit review.'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSelectManualTable = (e) => {
    e.preventDefault();
    const num = Number(manualTableInput);
    if (Number.isInteger(num) && num >= 1) {
      navigate(`/menu?tableId=${num}`);
    }
  };

  if (loadingTable) {
    return <LoadingSpinner label="Verifying table QR code..." />;
  }

  // Invalid or missing table state
  if (tableError || !table) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 sm:p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-gold-50 border border-gold-300 text-gold-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-serif text-espresso-900">
              Invalid or Missing Table
            </h1>
            <p className="text-sm text-espresso-600 mt-1.5">{tableError}</p>
          </div>

          <form onSubmit={handleSelectManualTable} className="space-y-3 pt-2">
            <label
              htmlFor="manualTable"
              className="block text-xs font-semibold uppercase tracking-wide text-espresso-600"
            >
              Enter Table Number
            </label>
            <div className="flex gap-2">
              <input
                id="manualTable"
                type="number"
                min="1"
                value={manualTableInput}
                onChange={(e) => setManualTableInput(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-gold-400"
                placeholder="e.g. 1"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold transition-colors"
              >
                Load Menu
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Order Confirmation & Live Kitchen Status View
  if (confirmedOrder) {
    const activeStepIndex = ORDER_STEPS.indexOf(confirmedOrder.status);

    return (
      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cream-200 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                  Order Confirmed
                </p>
                <h1 className="text-xl font-bold font-serif text-espresso-900">
                  {confirmedOrder.orderNumber}
                </h1>
                <p className="text-xs text-espresso-500 mt-0.5">
                  Table #{confirmedOrder.tableNumber} • {formatDateTime(confirmedOrder.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge status={confirmedOrder.status} />
              <button
                type="button"
                onClick={refreshTrackedOrder}
                className="p-1.5 rounded-lg border border-cream-300 bg-white text-espresso-600 hover:bg-cream-200"
                title="Refresh status"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Stepper */}
          {confirmedOrder.status !== 'Cancelled' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-medium text-espresso-600">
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
                        className={`h-2 rounded-full transition-colors ${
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

          {/* Items Summary */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-espresso-900">Order Summary</h2>
            <div className="divide-y divide-cream-200 border border-cream-300 rounded-xl overflow-hidden">
              {confirmedOrder.items.map((item, idx) => (
                <div
                  key={`${item.menuItem}-${idx}`}
                  className="flex items-center justify-between px-4 py-3 text-sm bg-white"
                >
                  <div>
                    <p className="font-medium text-espresso-900">{item.name}</p>
                    <p className="text-xs text-espresso-500">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-espresso-900">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3.5 bg-cream-100 font-bold text-espresso-900">
                <span>Total Amount</span>
                <span className="text-lg text-gold-700">
                  {formatCurrency(confirmedOrder.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold transition-colors"
            >
              Order More Items
            </button>
            {!reviewSubmitted ? (
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gold-50 hover:bg-gold-100 text-gold-700 border border-gold-300 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Star className="w-4 h-4 fill-gold-400 text-gold-500" />
                <span>Rate Your Experience</span>
              </button>
            ) : (
              <Link
                to="/reviews"
                className="flex-1 py-2.5 px-4 rounded-xl bg-cream-200 hover:bg-cream-300 text-espresso-900 text-sm font-semibold text-center transition-colors"
              >
                View All Reviews
              </Link>
            )}
          </div>
        </div>

        {/* Review Modal */}
        <Modal
          isOpen={reviewOpen}
          onClose={() => setReviewOpen(false)}
          title="Share Your Dining Feedback"
        >
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1.5">
                Your Rating
              </label>
              <StarRating
                value={reviewForm.rating}
                onChange={(r) => setReviewForm((prev) => ({ ...prev, rating: r }))}
                size="lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={reviewForm.customerName}
                onChange={(e) =>
                  setReviewForm((prev) => ({ ...prev, customerName: e.target.value }))
                }
                placeholder="Enter your name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1.5">
                Feedback
              </label>
              <textarea
                rows={3}
                required
                minLength={3}
                value={reviewForm.comment}
                onChange={(e) =>
                  setReviewForm((prev) => ({ ...prev, comment: e.target.value }))
                }
                placeholder="How was the food and service?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {submittingReview ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Review</span>
              )}
            </button>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-6">
      {/* Verified Table Banner */}
      <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold font-serif text-espresso-900">
                {table.name || `Table ${table.tableNumber}`}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gold-50 text-gold-700 border border-gold-300">
                Table #{table.tableNumber}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-espresso-600">
              {table.location} • Seats {table.capacity} • Order directly to kitchen
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCartModalOpen(true)}
          className="hidden sm:inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold border border-gold-500/40 transition-colors"
        >
          <ShoppingBag className="w-4 h-4 text-gold-300" />
          <span>Cart ({totalItems})</span>
          {totalItems > 0 && (
            <span className="px-2 py-0.5 rounded-lg bg-gold-500 text-white text-xs">
              {formatCurrency(totalAmount)}
            </span>
          )}
        </button>
      </div>

      {/* Search & Category Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, paneer, biryani, drinks..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream-50 border border-cream-300 text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
              vegOnly
                ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                : 'bg-cream-50 border-cream-300 text-espresso-700 hover:bg-cream-200'
            }`}
          >
            {vegOnly ? '✓ Veg Only' : 'Veg Only'}
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-espresso-900 text-gold-200 border border-gold-500/40'
                  : 'bg-cream-50 text-espresso-700 border border-cream-300 hover:bg-cream-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {loadingMenu ? (
        <LoadingSpinner label="Loading digital menu..." />
      ) : menuError ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-5 flex items-center justify-between">
          <p className="text-sm font-medium">{menuError}</p>
          <button
            type="button"
            onClick={loadMenu}
            className="px-3.5 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      ) : menuItems.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dishes found"
          description="Try clearing your search or choosing another category."
          action={
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                setVegOnly(false);
              }}
              className="px-4 py-2 rounded-xl bg-espresso-900 text-cream-50 text-sm font-semibold"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {menuItems.map((item) => {
            const qty = getItemQty(item._id);
            return (
              <div
                key={item._id}
                className={`bg-cream-50 rounded-2xl border border-cream-300 overflow-hidden flex flex-col shadow-sm transition-shadow hover:shadow-md ${
                  !item.available ? 'opacity-75' : ''
                }`}
              >
                <div className="relative">
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    className="w-full aspect-[16/10] object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold bg-cream-50/95 border ${
                        item.isVegetarian
                          ? 'text-emerald-700 border-emerald-300'
                          : 'text-rose-700 border-rose-300'
                      }`}
                    >
                      {item.isVegetarian ? 'VEG' : 'NON-VEG'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-espresso-900/85 text-gold-200">
                      {item.category}
                    </span>
                  </div>
                  {!item.available && (
                    <div className="absolute inset-0 bg-espresso-950/55 flex items-center justify-center">
                      <span className="px-3.5 py-1 rounded-full bg-cream-50 text-espresso-900 text-xs font-bold border border-cream-300">
                        Currently Unavailable
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-espresso-900 leading-snug">
                        {item.name}
                      </h3>
                      <span className="text-base font-bold text-gold-700 whitespace-nowrap">
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                    <p className="text-xs text-espresso-600 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-cream-200">
                    <span className="inline-flex items-center gap-1 text-xs text-espresso-500">
                      <Clock className="w-3.5 h-3.5 text-gold-600" />
                      {item.prepTimeMinutes || 15} mins
                    </span>

                    {!item.available ? (
                      <span className="text-xs font-semibold text-rose-600">Sold Out</span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => addItem(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-2 bg-gold-50 border border-gold-300 rounded-xl px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item._id, qty - 1)}
                          className="w-7 h-7 rounded-lg bg-white text-gold-700 hover:bg-gold-100 flex items-center justify-center shadow-sm"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-sm font-bold text-espresso-900 w-5 text-center">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item._id, qty + 1)}
                          className="w-7 h-7 rounded-lg bg-white text-gold-700 hover:bg-gold-100 flex items-center justify-center shadow-sm"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Mobile / Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => setCartModalOpen(true)}
            className="w-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 px-5 py-3.5 rounded-2xl shadow-xl border border-gold-500/50 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gold-500 text-white flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold">
                  {totalItems} {totalItems === 1 ? 'Item' : 'Items'} in Cart
                </p>
                <p className="text-xs text-cream-200">Table #{table.tableNumber}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-gold-300">
                {formatCurrency(totalAmount)}
              </span>
              <span className="text-xs font-semibold bg-gold-500/20 text-gold-200 px-2.5 py-1 rounded-lg border border-gold-400/30">
                View Order →
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Order Summary Modal */}
      <Modal
        isOpen={cartModalOpen}
        onClose={() => setCartModalOpen(false)}
        title={`Order Summary • Table #${table.tableNumber}`}
        maxWidth="max-w-lg"
      >
        {!items.length ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Add dishes from the menu to place your order."
          />
        ) : (
          <form onSubmit={handleConfirmOrder} className="space-y-5">
            <div className="divide-y divide-cream-200 border border-cream-300 rounded-xl overflow-hidden">
              {items.map((item) => (
                <div
                  key={item._id}
                  className="p-3.5 flex items-center justify-between gap-3 bg-white"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-espresso-900 truncate">{item.name}</p>
                    <p className="text-xs text-espresso-500">
                      {formatCurrency(item.price)} each
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 border border-cream-300 rounded-lg p-0.5 bg-cream-50">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        className="p-1 text-espresso-700 hover:bg-cream-200 rounded"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        className="p-1 text-espresso-700 hover:bg-cream-200 rounded"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-espresso-900 w-16 text-right">
                      {formatCurrency(item.price * item.quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeItem(item._id)}
                      className="p-1.5 text-espresso-400 hover:text-rose-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-espresso-700 mb-1">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Guest"
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-espresso-700 mb-1">
                  Cooking Note (Optional)
                </label>
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="e.g., Less spicy, no onion"
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
            </div>

            <div className="bg-cream-100 rounded-xl p-4 flex items-center justify-between border border-cream-300">
              <div>
                <p className="text-xs font-semibold text-espresso-700">Estimated Total</p>
                <p className="text-xs text-espresso-500">Verified on server when placed</p>
              </div>
              <p className="text-xl font-bold text-gold-700">{formatCurrency(totalAmount)}</p>
            </div>

            <button
              type="submit"
              disabled={placingOrder}
              className="w-full py-3 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              {placingOrder ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Placing Order...</span>
                </>
              ) : (
                <span>Confirm & Place Order</span>
              )}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default CustomerMenuPage;
