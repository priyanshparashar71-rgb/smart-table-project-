import { useCallback, useEffect, useState } from 'react';
import { Search, Users, RefreshCw } from 'lucide-react';
import { getCustomersList, toggleCustomerStatus } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters';

const AdminCustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { showToast } = useToast();

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCustomersList(search.trim());
      setCustomers(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load customers.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => loadCustomers(), 200);
    return () => clearTimeout(t);
  }, [loadCustomers]);

  const handleToggleStatus = async (customer) => {
    const next = !customer.isActive;
    try {
      await toggleCustomerStatus(customer._id, next);
      showToast(
        `${customer.name} ${next ? 'activated' : 'deactivated'}.`,
        'info'
      );
      setCustomers((prev) =>
        prev.map((c) => (c._id === customer._id ? { ...c, isActive: next } : c))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update customer status.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            Customer Management
          </h1>
          <p className="text-sm text-espresso-600">
            View registered customers, order activity, total spend, and account status
          </p>
        </div>

        <button
          type="button"
          onClick={loadCustomers}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 text-sm font-semibold text-espresso-800 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4 text-gold-600" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading registered customers..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : !customers.length ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Registered customer accounts will appear here."
        />
      ) : (
        <div className="bg-cream-50 rounded-2xl border border-cream-300 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-200/70 border-b border-cream-300 text-[11px] font-semibold uppercase tracking-wider text-espresso-700">
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4">Last Order</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 text-sm bg-white">
                {customers.map((cust) => (
                  <tr key={cust._id} className="hover:bg-cream-100/60">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-espresso-900">{cust.name}</p>
                      <p className="text-xs text-espresso-500">{cust.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-espresso-700">
                      {cust.phone || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-espresso-900">
                      {cust.orderCount || 0}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gold-700">
                      {formatCurrency(cust.totalSpent || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-espresso-500">
                      {cust.lastOrderAt ? formatDateTime(cust.lastOrderAt) : 'No orders yet'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(cust)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          cust.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {cust.isActive ? '● Active' : '○ Deactivated'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomersPage;
