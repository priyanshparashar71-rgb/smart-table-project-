import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Clock,
  AlertTriangle,
  QrCode,
  Lock,
  UtensilsCrossed,
} from 'lucide-react';
import { verifyTable } from '../../services/tableService';
import { getMenuItems } from '../../services/menuService';
import { getPublicCategories } from '../../services/customerService';
import { useCart } from '../../context/CartContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import FoodImage from '../../components/FoodImage';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';

const DEFAULT_CATEGORIES = [
  'Starters',
  'Main Course',
  'Rice',
  'Breads',
  'Desserts',
  'Beverages',
];

const UNAVAILABLE_MSG =
  'Sorry, this table is currently unavailable. Please contact restaurant staff.';

const CustomerMenuPage = () => {
  const [searchParams] = useSearchParams();
  const { tableId: paramTableId } = useParams();

  // QR table comes from `/table/:tableToken` or `?tableId=X`, or re-verifies cached session token on refresh
  const urlIdentifier = paramTableId || searchParams.get('tableId') || '';

  const {
    items,
    verifiedTable,
    setVerifiedTable,
    addItem,
    updateQuantity,
    totalItems,
    totalAmount,
  } = useCart();

  const effectiveIdentifier =
    urlIdentifier || verifiedTable?.tableToken || (verifiedTable?.tableNumber ? String(verifiedTable.tableNumber) : '');

  const [tableError, setTableError] = useState('');
  const [verifyingTable, setVerifyingTable] = useState(Boolean(effectiveIdentifier));

  const [categories, setCategories] = useState(['All', ...DEFAULT_CATEGORIES]);
  const [menuItems, setMenuItems] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  // Always verify scanned or session-cached QR table token against backend on load/refresh
  useEffect(() => {
    if (!effectiveIdentifier) {
      setVerifyingTable(false);
      return undefined;
    }

    let active = true;
    const check = async () => {
      setVerifyingTable(true);
      setTableError('');
      try {
        const res = await verifyTable(effectiveIdentifier);
        if (active) {
          setVerifiedTable(res.data);
        }
      } catch (err) {
        if (active) {
          setVerifiedTable(null);
          setTableError(getErrorMessage(err, UNAVAILABLE_MSG));
        }
      } finally {
        if (active) setVerifyingTable(false);
      }
    };

    check();
    return () => {
      active = false;
    };
    // Only re-run when URL identifier changes or initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlIdentifier]);

  useEffect(() => {
    getPublicCategories()
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCategories(['All', ...res.data.map((c) => c.name)]);
        }
      })
      .catch(() => {});
  }, []);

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
    const timer = setTimeout(() => loadMenu(), 200);
    return () => clearTimeout(timer);
  }, [loadMenu]);

  const getItemQty = (id) => {
    const found = items.find((i) => i._id === id);
    return found ? found.quantity : 0;
  };

  if (verifyingTable) {
    return <LoadingSpinner label="Verifying your table QR code..." />;
  }

  // Invalid, deleted, or inactive/unavailable QR code -> show clear message and block ordering
  if (tableError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="bg-cream-50 rounded-2xl border border-rose-200 p-6 sm:p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold font-serif text-espresso-900">
              Table Unavailable
            </h1>
            <p className="text-sm text-espresso-700 leading-relaxed">{tableError}</p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-espresso-900 text-gold-200 text-xs font-semibold"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-6">
      {/* Verified Table Banner */}
      {verifiedTable ? (
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold font-serif text-espresso-900">
                  {verifiedTable.name || `Table ${verifiedTable.tableNumber}`}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gold-50 text-gold-700 border border-gold-300">
                  <Lock className="w-3 h-3" />
                  Table #{verifiedTable.tableNumber}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-espresso-600">
                {verifiedTable.location} • Seats {verifiedTable.capacity}
                {verifiedTable.tableToken ? ` • QR ${verifiedTable.tableToken}` : ''}
              </p>
            </div>
          </div>

          <Link
            to="/customer/cart"
            className="hidden sm:inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold border border-gold-500/40 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-gold-300" />
            <span>View Cart ({totalItems})</span>
            {totalItems > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-gold-500 text-white text-xs">
                {formatCurrency(totalAmount)}
              </span>
            )}
          </Link>
        </div>
      ) : (
        <div className="bg-gold-50 rounded-2xl border border-gold-300 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <QrCode className="w-6 h-6 text-gold-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-espresso-900">
                Browse Menu • Scan Your Table QR Code to Order
              </h2>
              <p className="text-xs sm:text-sm text-espresso-700">
                Point your mobile camera at the QR code on your table to link your order.
              </p>
            </div>
          </div>
          <Link
            to="/"
            className="px-4 py-2 rounded-xl bg-espresso-900 text-gold-200 text-xs font-semibold self-start sm:self-auto whitespace-nowrap"
          >
            Go to Home
          </Link>
        </div>
      )}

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
          {categories.map((cat) => (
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

      {/* Sticky Bottom Cart CTA */}
      {totalItems > 0 && verifiedTable && (
        <div className="fixed bottom-20 sm:bottom-5 left-4 right-4 z-30 max-w-2xl mx-auto">
          <Link
            to="/customer/cart"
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
                <p className="text-xs text-cream-200">
                  Table #{verifiedTable.tableNumber}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-gold-300">
                {formatCurrency(totalAmount)}
              </span>
              <span className="text-xs font-semibold bg-gold-500/20 text-gold-200 px-2.5 py-1 rounded-lg border border-gold-400/30">
                Review Cart →
              </span>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
};

export default CustomerMenuPage;
