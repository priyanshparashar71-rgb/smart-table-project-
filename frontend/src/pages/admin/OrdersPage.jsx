import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, RefreshCw, ClipboardList, XCircle } from 'lucide-react';
import { getOrders, updateOrderStatus } from '../../services/orderService';
import { getTables } from '../../services/tableService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters';

const ORDER_STATUSES = [
  'All',
  'Pending',
  'Accepted',
  'Preparing',
  'Ready',
  'Served',
  'Cancelled',
];

const TRANSITION_OPTIONS = ['Pending', 'Accepted', 'Preparing', 'Ready', 'Served', 'Cancelled'];

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [tableFilter, setTableFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const { showToast } = useToast();

  useEffect(() => {
    getTables()
      .then((res) => setTables(res.data || []))
      .catch(() => {});
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (tableFilter) params.tableNumber = tableFilter;
      if (dateFilter) params.date = dateFilter;

      const res = await getOrders(params);
      setOrders(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, tableFilter, dateFilter]);

  useEffect(() => {
    const t = setTimeout(() => loadOrders(), 200);
    return () => clearTimeout(t);
  }, [loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const res = await updateOrderStatus(orderId, nextStatus);
      showToast(res.message || `Order updated to ${nextStatus}`, 'success');
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, status: nextStatus } : o))
      );
      if (selectedOrder?._id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, status: nextStatus }));
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update order status.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Order Management</h1>
          <p className="text-sm text-espresso-600">
            Search orders by ID, filter by date, table, or status, and manage fulfillment
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 text-sm font-semibold text-espresso-800 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4 text-gold-600" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order # or ID..."
            className="w-full pl-10 pr-3 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-cream-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>

        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-cream-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
        >
          <option value="">All Tables</option>
          {tables.map((t) => (
            <option key={t._id} value={t.tableNumber}>
              Table #{t.tableNumber} ({t.location})
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
          {(search || statusFilter !== 'All' || tableFilter || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setTableFilter('');
                setDateFilter('');
              }}
              className="px-3 py-2 rounded-xl border border-cream-300 bg-white text-xs font-semibold text-espresso-700 hover:bg-cream-200"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : !orders.length ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders found"
          description="Try adjusting your search query or filters."
        />
      ) : (
        <div className="bg-cream-50 rounded-2xl border border-cream-300 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-200/70 border-b border-cream-300 text-[11px] font-semibold uppercase tracking-wider text-espresso-700">
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Table</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 text-sm bg-white">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-cream-100/60">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-espresso-900">{order.orderNumber}</p>
                      <p className="text-xs text-espresso-500">{formatDateTime(order.createdAt)}</p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-espresso-800 whitespace-nowrap">
                      Table #{order.tableNumber}
                    </td>
                    <td className="py-3.5 px-4 text-espresso-700">
                      {order.customerName || 'Guest'}
                    </td>
                    <td className="py-3.5 px-4 text-espresso-600 whitespace-nowrap">
                      {order.items?.reduce((s, i) => s + i.quantity, 0)} items
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gold-700 whitespace-nowrap">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={order.status} />
                        {order.status !== 'Cancelled' && (
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                            className="px-2 py-1 rounded-lg border border-cream-300 text-xs font-medium bg-cream-50"
                            aria-label="Update status"
                          >
                            {TRANSITION_OPTIONS.filter(
                              (opt) => !(order.status === 'Served' && opt === 'Cancelled')
                            ).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cream-200 hover:bg-cream-300 text-espresso-800 text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                        {order.status !== 'Served' && order.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(order._id, 'Cancelled')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200"
                            title="Cancel Order"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : ''}
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-cream-100 p-3.5 rounded-xl border border-cream-300">
              <div>
                <p className="text-xs text-espresso-500">Table & Guest</p>
                <p className="text-sm font-bold text-espresso-900">
                  Table #{selectedOrder.tableNumber} • {selectedOrder.customerName || 'Guest'}
                </p>
                <p className="text-xs text-espresso-500 mt-0.5">
                  {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <StatusBadge status={selectedOrder.status} />
            </div>

            {selectedOrder.customerNote && (
              <div className="p-3 rounded-xl bg-gold-50 border border-gold-300 text-xs text-espresso-900">
                <span className="font-bold">Customer Note:</span> {selectedOrder.customerNote}
              </div>
            )}

            <div className="divide-y divide-cream-200 border border-cream-300 rounded-xl overflow-hidden">
              {selectedOrder.items.map((item, idx) => (
                <div
                  key={`${item.menuItem}-${idx}`}
                  className="px-4 py-3 flex items-center justify-between text-sm bg-white"
                >
                  <div>
                    <p className="font-semibold text-espresso-900">{item.name}</p>
                    <p className="text-xs text-espresso-500">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-bold text-espresso-900">{formatCurrency(item.subtotal)}</p>
                </div>
              ))}
              <div className="px-4 py-3.5 bg-cream-100 flex items-center justify-between font-bold">
                <span className="text-espresso-800">Total Amount</span>
                <span className="text-lg text-gold-700">
                  {formatCurrency(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default OrdersPage;
