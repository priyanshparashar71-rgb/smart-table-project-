import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChefHat,
  RefreshCw,
  Clock,
  CheckCircle2,
  Flame,
  BellRing,
  LogOut,
  LayoutDashboard,
  Loader2,
} from 'lucide-react';
import { getOrders, updateOrderStatus } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import usePolling from '../hooks/usePolling';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { formatTimeAgo, getErrorMessage } from '../utils/formatters';

const STATUS_TABS = ['Active', 'Pending', 'Accepted', 'Preparing', 'Ready', 'Served', 'All'];

const KitchenDisplayPage = () => {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('Active');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');
      try {
        const params = {};
        if (statusFilter !== 'All') {
          params.status = statusFilter;
        }
        const res = await getOrders(params);
        setOrders(res.data || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to fetch kitchen orders.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  usePolling(() => {
    loadOrders({ silent: true });
  }, 5000, true);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await updateOrderStatus(orderId, nextStatus);
      showToast(res.message || `Order marked as ${nextStatus}`, 'success');
      await loadOrders({ silent: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update order status.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getNextAction = (status) => {
    switch (status) {
      case 'Pending':
        return { label: 'Accept Order', next: 'Accepted', icon: CheckCircle2, cls: 'bg-sky-700 hover:bg-sky-800' };
      case 'Accepted':
        return { label: 'Start Preparing', next: 'Preparing', icon: Flame, cls: 'bg-gold-500 hover:bg-gold-600' };
      case 'Preparing':
        return { label: 'Mark Ready', next: 'Ready', icon: BellRing, cls: 'bg-emerald-600 hover:bg-emerald-700' };
      case 'Ready':
        return { label: 'Mark Served', next: 'Served', icon: CheckCircle2, cls: 'bg-espresso-900 hover:bg-espresso-800' };
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      {/* KDS Top Bar */}
      <header className="bg-espresso-900 text-cream-50 px-4 sm:px-6 py-3.5 sticky top-0 z-30 border-b border-gold-500/40 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold font-serif">
                  Kitchen Display System (KDS)
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gold-500/20 text-gold-300 border border-gold-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-pulse" />
                  Live 5s
                </span>
              </div>
              <p className="text-xs text-cream-200/80">
                Signed in as {user?.name} ({user?.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadOrders({ silent: true })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-espresso-800 hover:bg-espresso-700 text-xs font-semibold border border-gold-500/30 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-gold-300 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {user?.role === 'admin' && (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cream-50 text-espresso-900 hover:bg-cream-200 text-xs font-semibold transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-gold-600" />
                <span>Admin Dashboard</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="bg-cream-50 border-b border-cream-300 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-4 py-1.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${statusFilter === tab
                ? 'bg-espresso-900 text-gold-200 border border-gold-500/40'
                : 'bg-cream-200 text-espresso-700 hover:bg-cream-300'
                }`}
            >
              {tab === 'Active' ? 'Active Kitchen Queue' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {loading ? (
          <LoadingSpinner label="Loading kitchen tickets..." />
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 flex items-center justify-between">
            <p className="text-sm font-medium">{error}</p>
            <button
              type="button"
              onClick={() => loadOrders()}
              className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : !orders.length ? (
          <EmptyState
            icon={ChefHat}
            title="No orders in this queue"
            description="New table orders will automatically appear here as soon as customers confirm them."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {orders.map((order) => {
              const action = getNextAction(order.status);
              const ActionIcon = action?.icon;
              const isBusy = updatingId === order._id;

              return (
                <div
                  key={order._id}
                  className={`bg-cream-50 rounded-2xl border-2 shadow-sm flex flex-col justify-between overflow-hidden ${order.status === 'Pending'
                    ? 'border-gold-400'
                    : order.status === 'Preparing'
                      ? 'border-amber-500'
                      : order.status === 'Ready'
                        ? 'border-emerald-500'
                        : 'border-cream-300'
                    }`}
                >
                  <div>
                    {/* Ticket Header */}
                    <div className="px-4 py-3.5 bg-cream-100 border-b border-cream-200 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-espresso-900 text-gold-300 text-xs font-bold">
                            Table #{order.tableNumber}
                          </span>
                          <span className="text-xs font-bold text-espresso-800">
                            {order.orderNumber}
                          </span>
                        </div>
                        <p className="text-xs text-espresso-600 mt-1 inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-gold-600" />
                          <span>
                            {formatTimeAgo(order.createdAt)} •{' '}
                            {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>

                    {/* Items */}
                    <div className="p-4 space-y-2.5">
                      <ul className="divide-y divide-cream-200">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${item.menuItem}-${idx}`}
                            className="py-2 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="w-7 h-7 rounded-lg bg-gold-50 border border-gold-300 text-gold-700 text-xs font-bold flex items-center justify-center shrink-0">
                                {item.quantity}×
                              </span>
                              <span className="text-sm font-semibold text-espresso-900">
                                {item.name}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {order.customerNote && (
                        <div className="p-2.5 rounded-xl bg-gold-50 border border-gold-300 text-xs text-espresso-900">
                          <span className="font-bold">Note:</span> {order.customerNote}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Ticket Actions */}
                  <div className="px-4 py-3 bg-cream-100 border-t border-cream-200 flex items-center gap-2">
                    {action ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order._id, action.next)}
                        className={`flex-1 py-2.5 px-3 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${action.cls}`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          ActionIcon && <ActionIcon className="w-4 h-4" />
                        )}
                        <span>{action.label}</span>
                      </button>
                    ) : (
                      <div className="flex-1 text-center text-xs font-semibold text-espresso-500 py-1.5">
                        Order {order.status}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default KitchenDisplayPage;
