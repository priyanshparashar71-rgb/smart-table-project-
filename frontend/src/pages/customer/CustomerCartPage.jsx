import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Lock,
  Loader2,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { placeOrder } from '../../services/orderService';
import { verifyTable } from '../../services/tableService';
import EmptyState from '../../components/EmptyState';
import FoodImage from '../../components/FoodImage';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';

const UNAVAILABLE_MSG =
  'Sorry, this table is currently unavailable. Please contact restaurant staff.';

const CustomerCartPage = () => {
  const { restaurantInfo } = useOutletContext() || {};
  const { customerUser } = useAuth();
  const {
    items,
    verifiedTable,
    setVerifiedTable,
    updateQuantity,
    removeItem,
    clearCart,
    totalAmount,
    setLastOrderNumber,
  } = useCart();

  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [customerNote, setCustomerNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [tableUnavailableMsg, setTableUnavailableMsg] = useState('');

  const { showToast } = useToast();
  const navigate = useNavigate();

  // Re-validate table availability on checkout mount/refresh
  useEffect(() => {
    const token = verifiedTable?.tableToken || verifiedTable?.tableNumber;
    if (!token) return;
    verifyTable(String(token))
      .then((res) => {
        setVerifiedTable(res.data);
        setTableUnavailableMsg('');
      })
      .catch((err) => {
        setVerifiedTable(null);
        setTableUnavailableMsg(getErrorMessage(err, UNAVAILABLE_MSG));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guestOrderingBlocked =
    restaurantInfo?.allowGuestOrdering === false && !customerUser;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!verifiedTable || !items.length) return;

    setPlacing(true);
    try {
      const res = await placeOrder({
        tableToken: verifiedTable.tableToken || undefined,
        tableId: verifiedTable.tableToken || verifiedTable.tableNumber,
        customerName: customerName.trim() || customerUser?.name || 'Guest',
        customerNote: customerNote.trim(),
        items: items.map((i) => ({ menuItemId: i._id, quantity: i.quantity })),
      });
      const orderNum = res.data.orderNumber;
      setLastOrderNumber(orderNum);
      clearCart();
      showToast(`Order ${orderNum} sent to kitchen!`, 'success');
      navigate(`/customer/orders?track=${encodeURIComponent(orderNum)}`);
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to place order.');
      showToast(msg, 'error');
      if (msg.toLowerCase().includes('unavailable')) {
        setTableUnavailableMsg(msg);
      }
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Your Cart & Checkout</h1>
          <p className="text-sm text-espresso-600">
            Review your items and confirm your order straight to the kitchen
          </p>
        </div>
        <Link
          to="/customer/menu"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 text-xs font-semibold text-espresso-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Add More Items</span>
        </Link>
      </div>

      {/* Verified Table Status */}
      {tableUnavailableMsg ? (
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-900">Table Unavailable</p>
            <p className="text-xs text-rose-700 mt-0.5">{tableUnavailableMsg}</p>
          </div>
        </div>
      ) : verifiedTable ? (
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-50 border border-gold-300 text-gold-700 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-espresso-900">
                {verifiedTable.name || `Table ${verifiedTable.tableNumber}`}
              </p>
              <p className="text-xs text-espresso-600">
                {verifiedTable.location}
                {verifiedTable.tableToken ? ` • ${verifiedTable.tableToken}` : ''}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gold-50 text-gold-700 border border-gold-300">
            <Lock className="w-3 h-3" />
            Table #{verifiedTable.tableNumber} Locked
          </span>
        </div>
      ) : (
        <div className="bg-amber-50 rounded-2xl border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-900">No Verified Table Detected</p>
              <p className="text-xs text-amber-800">
                Please scan the QR code at your restaurant table before placing an order.
              </p>
            </div>
          </div>
          <Link
            to="/"
            className="px-3.5 py-2 rounded-xl bg-espresso-900 text-gold-200 text-xs font-semibold self-start sm:self-auto"
          >
            Return to Home
          </Link>
        </div>
      )}

      {!items.length ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Explore our digital menu and add your favorite dishes."
          action={
            <Link
              to="/customer/menu"
              className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold"
            >
              Browse Menu
            </Link>
          }
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Items List */}
          <div className="lg:col-span-7 bg-cream-50 rounded-2xl border border-cream-300 divide-y divide-cream-200 overflow-hidden shadow-sm">
            {items.map((item) => (
              <div key={item._id} className="p-4 flex items-center gap-3.5">
                <FoodImage
                  src={item.image}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-cream-300"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-espresso-900 truncate">{item.name}</p>
                  <p className="text-xs text-espresso-500">{formatCurrency(item.price)} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 border border-cream-300 rounded-xl p-1 bg-white">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-1 text-espresso-700 hover:bg-cream-200 rounded-lg"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-1 text-espresso-700 hover:bg-cream-200 rounded-lg"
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

          {/* Checkout Box */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-5 bg-cream-50 rounded-2xl border border-cream-300 p-5 space-y-4 shadow-sm"
          >
            <h2 className="text-lg font-bold font-serif text-espresso-900">Order Details</h2>

            <div>
              <label className="block text-xs font-semibold text-espresso-700 mb-1">
                Guest Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={customerUser?.name || 'Guest'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso-700 mb-1">
                Special Kitchen Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="e.g., Less spicy, extra mint chutney..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            <div className="bg-cream-100 rounded-xl p-4 border border-cream-300 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-espresso-700">Total Amount</span>
                <span className="text-xl font-bold text-gold-700">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
              <p className="text-[11px] text-espresso-500">
                Final total is securely verified on our server when placed.
              </p>
            </div>

            {guestOrderingBlocked ? (
              <Link
                to="/customer/login"
                className="w-full py-3 px-4 rounded-xl bg-espresso-900 text-gold-200 text-sm font-bold flex items-center justify-center"
              >
                Sign In to Place Order
              </Link>
            ) : (
              <button
                type="submit"
                disabled={!verifiedTable || placing}
                className="w-full py-3 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {placing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending to Kitchen...</span>
                  </>
                ) : (
                  <span>Confirm & Place Order</span>
                )}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
};

export default CustomerCartPage;
