import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  IndianRupee,
  Armchair,
  Clock,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  Star,
  ArrowRight,
} from 'lucide-react';
import {
  getDashboardStats,
  getPopularItems,
  getRevenueOverview,
} from '../../services/dashboardService';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import SalesChart from '../../components/SalesChart';
import FoodImage from '../../components/FoodImage';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters';

const ORDER_STATUS_LIST = [
  { key: 'Pending', color: 'bg-gold-500' },
  { key: 'Accepted', color: 'bg-sky-600' },
  { key: 'Preparing', color: 'bg-amber-500' },
  { key: 'Ready', color: 'bg-emerald-600' },
  { key: 'Served', color: 'bg-espresso-700' },
  { key: 'Cancelled', color: 'bg-rose-500' },
];

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [revenueSeries, setRevenueSeries] = useState([]);
  const [popularItems, setPopularItems] = useState([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');
      try {
        const [statsRes, revRes, popRes] = await Promise.all([
          getDashboardStats(),
          getRevenueOverview(days),
          getPopularItems(6),
        ]);
        setStats(statsRes.data);
        setRevenueSeries(revRes.data || []);
        setPopularItems(popRes.data || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load dashboard analytics.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [days]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <LoadingSpinner label="Loading live restaurant analytics..." />;
  }

  if (error || !stats) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 flex items-center justify-between">
        <p className="text-sm font-medium text-rose-700">{error || 'Unable to load dashboard.'}</p>
        <button
          type="button"
          onClick={() => loadDashboard()}
          className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      sub: `${stats.todayOrdersCount} orders today`,
      icon: ShoppingBag,
      iconCls: 'bg-espresso-900 text-gold-300',
    },
    {
      label: "Today's Revenue",
      value: formatCurrency(stats.todayRevenue),
      sub: `Total: ${formatCurrency(stats.totalRevenue)}`,
      icon: IndianRupee,
      iconCls: 'bg-gold-500 text-white',
    },
    {
      label: 'Total Tables',
      value: stats.totalTables,
      sub: `${stats.availableTables} Available • ${stats.occupiedTables} Occupied`,
      icon: Armchair,
      iconCls: 'bg-gold-100 text-gold-700 border border-gold-300',
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders,
      sub: `${stats.activeOrders} active in kitchen`,
      icon: Clock,
      iconCls: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Completed Orders',
      value: stats.completedOrders,
      sub: `${stats.averageRating} ★ (${stats.totalReviews} reviews)`,
      icon: CheckCircle2,
      iconCls: 'bg-emerald-100 text-emerald-700',
    },
  ];

  const totalStatusCount = Math.max(stats.totalOrders, 1);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Admin Dashboard</h1>
          <p className="text-sm text-espresso-600">
            Real-time overview of orders, tables, revenue, and kitchen throughput
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard({ silent: true })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 text-sm font-semibold text-espresso-800 self-start sm:self-auto transition-colors"
        >
          <RefreshCw className={`w-4 h-4 text-gold-600 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI Cards (balanced responsive columns to preserve card ratios) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-cream-50 rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-espresso-600 uppercase tracking-wide">
                  {card.label}
                </span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconCls}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-espresso-900">{card.value}</p>
                <p className="text-xs text-espresso-500 mt-1">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Status Strip */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-espresso-600">Available Tables</p>
            <p className="text-2xl font-bold text-emerald-700 mt-0.5">{stats.availableTables}</p>
          </div>
          <StatusBadge status="Available" />
        </div>
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-espresso-600">Occupied Tables</p>
            <p className="text-2xl font-bold text-rose-700 mt-0.5">{stats.occupiedTables}</p>
          </div>
          <StatusBadge status="Occupied" />
        </div>
        <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-espresso-600">Reserved Tables</p>
            <p className="text-2xl font-bold text-gold-700 mt-0.5">{stats.reservedTables}</p>
          </div>
          <StatusBadge status="Reserved" />
        </div>
      </div>

      {/* Chart + Order Status Overview */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-cream-50 rounded-2xl border border-cream-300 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gold-50 border border-gold-200 text-gold-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold font-serif text-espresso-900">Sales Overview</h2>
                <p className="text-xs text-espresso-500">Daily non-cancelled revenue from MongoDB</p>
              </div>
            </div>

            <div className="inline-flex rounded-xl bg-cream-200 p-1 border border-cream-300">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    days === d
                      ? 'bg-espresso-900 text-gold-200 shadow-sm'
                      : 'text-espresso-700 hover:text-espresso-900'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>

          <SalesChart data={revenueSeries} />
        </div>

        <div className="lg:col-span-4 bg-cream-50 rounded-2xl border border-cream-300 p-5 sm:p-6 space-y-4 shadow-sm">
          <div>
            <h2 className="text-base font-bold font-serif text-espresso-900">
              Order Status Overview
            </h2>
            <p className="text-xs text-espresso-500">
              Breakdown across all {stats.totalOrders} orders
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {ORDER_STATUS_LIST.map((item) => {
              const count = stats.orderStatusOverview?.[item.key] || 0;
              const pct = Math.round((count / totalStatusCount) * 100);
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-espresso-800">{item.key}</span>
                    <span className="text-espresso-600">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-cream-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Popular Menu Items + Recent Orders */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-cream-50 rounded-2xl border border-cream-300 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-serif text-espresso-900">
                Popular Menu Items
              </h2>
              <p className="text-xs text-espresso-500">Top ordered dishes</p>
            </div>
            <Link
              to="/admin/menu"
              className="text-xs font-semibold text-gold-600 hover:text-gold-700 inline-flex items-center gap-1"
            >
              <span>Manage Menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!popularItems.length ? (
            <p className="text-sm text-espresso-500 py-6 text-center">No order history yet.</p>
          ) : (
            <div className="divide-y divide-cream-200">
              {popularItems.map((item, idx) => (
                <div key={item.menuItemId || idx} className="py-3 flex items-center gap-3">
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-cream-300"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-espresso-900 truncate">{item.name}</p>
                    <p className="text-xs text-espresso-500">
                      {item.category} • {item.totalOrdered} sold
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gold-700">
                      {formatCurrency(item.totalRevenue)}
                    </p>
                    <p className="text-[11px] text-espresso-500 inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-gold-400 text-gold-500" />
                      #{idx + 1}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-cream-50 rounded-2xl border border-cream-300 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-serif text-espresso-900">Recent Orders</h2>
              <p className="text-xs text-espresso-500">Latest table orders placed</p>
            </div>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-gold-600 hover:text-gold-700 inline-flex items-center gap-1"
            >
              <span>All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!stats.recentOrders?.length ? (
            <p className="text-sm text-espresso-500 py-6 text-center">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-cream-300 text-[11px] font-semibold uppercase tracking-wider text-espresso-600">
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 px-3">Table</th>
                    <th className="py-2.5 px-3">Items</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200 text-sm">
                  {stats.recentOrders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-cream-100/70">
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-espresso-900">{ord.orderNumber}</p>
                        <p className="text-xs text-espresso-500">{formatDateTime(ord.createdAt)}</p>
                      </td>
                      <td className="py-3 px-3 font-medium text-espresso-800 whitespace-nowrap">
                        Table #{ord.tableNumber}
                      </td>
                      <td className="py-3 px-3 text-espresso-600 whitespace-nowrap">
                        {ord.items?.reduce((s, i) => s + i.quantity, 0) || 0} items
                      </td>
                      <td className="py-3 px-3 font-bold text-espresso-900 whitespace-nowrap">
                        {formatCurrency(ord.totalAmount)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <StatusBadge status={ord.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
