import { useCallback, useEffect, useState } from 'react';
import {
  ChefHat,
  RefreshCw,
  Clock,
  CheckCircle2,
  Flame,
  BellRing,
  Loader2,
} from 'lucide-react';
import {
  getKitchenOrders,
  updateKitchenOrderStatus,
} from '../../services/kitchenService';
import { useToast } from '../../context/ToastContext';
import usePolling from '../../hooks/usePolling';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatTimeAgo, getErrorMessage } from '../../utils/formatters';

const KitchenBoard = ({
  statusFilter,
  showSummaryCards = false,
  emptyTitle = 'No orders in this queue',
  emptyDescription = 'New table orders appear automatically via live polling.',
}) => {
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({
    Pending: 0,
    Accepted: 0,
    Preparing: 0,
    Ready: 0,
    Served: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  const { showToast } = useToast();

  const loadOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');
      try {
        const res = await getKitchenOrders(statusFilter);
        setOrders(res.data || []);
        if (res.counts) setCounts(res.counts);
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
      const res = await updateKitchenOrderStatus(orderId, nextStatus);
      showToast(res.message || `Order marked as ${nextStatus}`, 'success');
      await loadOrders({ silent: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update order status.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const getNextAction = (status) => {
    switch (status) {
      case 'Pending':
        return {
          label: 'Accept Order',
          next: 'Accepted',
          icon: CheckCircle2,
          cls: 'bg-sky-600 hover:bg-sky-700',
        };
      case 'Accepted':
        return {
          label: 'Start Preparing',
          next: 'Preparing',
          icon: Flame,
          cls: 'bg-gold-500 hover:bg-gold-600 text-espresso-950',
        };
      case 'Preparing':
        return {
          label: 'Mark Ready',
          next: 'Ready',
          icon: BellRing,
          cls: 'bg-emerald-600 hover:bg-emerald-700',
        };
      case 'Ready':
        return {
          label: 'Mark Served',
          next: 'Served',
          icon: CheckCircle2,
          cls: 'bg-espresso-900 hover:bg-espresso-800',
        };
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {showSummaryCards && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Pending', val: counts.Pending, cls: 'border-gold-400/50 text-gold-300' },
            { label: 'Accepted', val: counts.Accepted, cls: 'border-sky-400/50 text-sky-300' },
            { label: 'Preparing', val: counts.Preparing, cls: 'border-amber-400/50 text-amber-300' },
            { label: 'Ready', val: counts.Ready, cls: 'border-emerald-400/50 text-emerald-300' },
            { label: 'Served', val: counts.Served, cls: 'border-espresso-700 text-cream-200' },
          ].map((c) => (
            <div
              key={c.label}
              className={`bg-espresso-900 rounded-2xl border p-4 flex items-center justify-between ${c.cls}`}
            >
              <span className="text-xs font-semibold uppercase tracking-wide">{c.label}</span>
              <span className="text-2xl font-bold">{c.val}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => loadOrders({ silent: true })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-espresso-800 hover:bg-espresso-700 border border-espresso-700 text-xs font-semibold text-gold-300"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Sync Queue</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading kitchen tickets..." />
      ) : error ? (
        <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 rounded-xl p-4 flex items-center justify-between">
          <p className="text-sm font-medium">{error}</p>
          <button
            type="button"
            onClick={() => loadOrders()}
            className="px-3 py-1.5 rounded-lg bg-rose-900 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : !orders.length ? (
        <EmptyState icon={ChefHat} title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {orders.map((order) => {
            const action = getNextAction(order.status);
            const ActionIcon = action?.icon;
            const isBusy = updatingId === order._id;

            return (
              <div
                key={order._id}
                className={`bg-cream-50 text-espresso-900 rounded-2xl border-4 shadow-lg flex flex-col justify-between overflow-hidden ${
                  order.status === 'Pending'
                    ? 'border-gold-400'
                    : order.status === 'Accepted'
                    ? 'border-sky-500'
                    : order.status === 'Preparing'
                    ? 'border-amber-500'
                    : order.status === 'Ready'
                    ? 'border-emerald-500'
                    : 'border-cream-300'
                }`}
              >
                <div>
                  {/* Ticket Header */}
                  <div className="px-4 py-3.5 bg-cream-200/70 border-b border-cream-300 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-lg bg-espresso-900 text-gold-300 text-sm font-extrabold">
                          Table #{order.tableNumber}
                        </span>
                        <span className="text-xs font-bold text-espresso-800">
                          {order.orderNumber}
                        </span>
                      </div>
                      <p className="text-xs text-espresso-600 mt-1.5 inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-gold-700" />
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

                  {/* Ordered Items */}
                  <div className="p-4 space-y-3">
                    <ul className="divide-y divide-cream-200">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${item.name}-${idx}`}
                          className="py-2.5 flex items-center gap-3"
                        >
                          <span className="w-9 h-9 rounded-xl bg-espresso-900 text-gold-300 text-sm font-extrabold flex items-center justify-center shrink-0">
                            {item.quantity}×
                          </span>
                          <span className="text-base font-bold text-espresso-900">
                            {item.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.customerNote && (
                      <div className="p-3 rounded-xl bg-amber-100 border border-amber-400 text-xs text-espresso-950 font-medium">
                        <span className="font-bold uppercase tracking-wide">
                          Special Instructions:
                        </span>{' '}
                        {order.customerNote}
                      </div>
                    )}
                  </div>
                </div>

                {/* Touch-Friendly Action Footer */}
                <div className="px-4 py-3.5 bg-cream-100 border-t border-cream-300">
                  {action ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(order._id, action.next)}
                      className={`w-full py-3 px-4 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-sm ${action.cls}`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        ActionIcon && <ActionIcon className="w-5 h-5" />
                      )}
                      <span>{action.label}</span>
                    </button>
                  ) : (
                    <div className="text-center text-xs font-bold uppercase tracking-wider text-espresso-500 py-2">
                      Order {order.status}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default KitchenBoard;
