import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { getSalesReport } from '../../services/adminService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';

const toIsoDate = (date) => date.toISOString().slice(0, 10);

const AdminReportsPage = () => {
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 29);

  const [startDate, setStartDate] = useState(toIsoDate(thirtyDaysAgo));
  const [endDate, setEndDate] = useState(toIsoDate(today));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getSalesReport({ startDate, endDate });
      setReport(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to generate sales report.'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownloadCsv = () => {
    if (!report) return;
    const rows = [
      ['Date', 'Orders', 'Revenue (INR)'],
      ...report.dailyBreakdown.map((d) => [d.date, d.orders, d.revenue]),
      [],
      ['Category', 'Quantity Sold', 'Revenue (INR)'],
      ...report.categoryBreakdown.map((c) => [c.category, c.quantitySold, c.revenue]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-report-${startDate}-to-${endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Sales Reports</h1>
          <p className="text-sm text-espresso-600">
            Generate revenue, category performance, and order analytics by date range
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={!report}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 disabled:opacity-50 text-gold-200 text-sm font-semibold self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="bg-cream-50 rounded-2xl border border-cream-300 p-4 flex flex-wrap items-end gap-4 shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-espresso-700 mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-espresso-700 mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm"
          />
        </div>
        <button
          type="button"
          onClick={loadReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Generate Report</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Generating sales report..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : (
        report && (
          <>
            {/* Summary Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase text-espresso-600">Total Revenue</p>
                <p className="text-2xl font-bold text-gold-700 mt-1">
                  {formatCurrency(report.summary.totalRevenue)}
                </p>
              </div>
              <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase text-espresso-600">Total Orders</p>
                <p className="text-2xl font-bold text-espresso-900 mt-1">
                  {report.summary.totalOrders}
                </p>
              </div>
              <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase text-espresso-600">
                  Average Order Value
                </p>
                <p className="text-2xl font-bold text-espresso-900 mt-1">
                  {formatCurrency(report.summary.averageOrderValue)}
                </p>
              </div>
              <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase text-espresso-600">
                  Served / Cancelled
                </p>
                <p className="text-2xl font-bold text-espresso-900 mt-1">
                  {report.summary.completedOrders} / {report.summary.cancelledOrders}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Daily Breakdown */}
              <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-gold-600" />
                  <h2 className="text-lg font-bold font-serif text-espresso-900">
                    Daily Sales Breakdown
                  </h2>
                </div>
                {!report.dailyBreakdown.length ? (
                  <p className="text-sm text-espresso-500 py-6 text-center">
                    No sales recorded in this date range.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-cream-300 text-xs uppercase text-espresso-600">
                          <th className="py-2">Date</th>
                          <th className="py-2">Orders</th>
                          <th className="py-2 text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-200">
                        {report.dailyBreakdown.map((row) => (
                          <tr key={row.date}>
                            <td className="py-2.5 font-medium text-espresso-900">{row.date}</td>
                            <td className="py-2.5 text-espresso-700">{row.orders}</td>
                            <td className="py-2.5 text-right font-bold text-gold-700">
                              {formatCurrency(row.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Category Breakdown */}
              <div className="bg-cream-50 rounded-2xl border border-cream-300 p-5 space-y-4 shadow-sm">
                <h2 className="text-lg font-bold font-serif text-espresso-900">
                  Revenue by Category
                </h2>
                {!report.categoryBreakdown.length ? (
                  <p className="text-sm text-espresso-500 py-6 text-center">
                    No category sales data in this period.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-cream-300 text-xs uppercase text-espresso-600">
                          <th className="py-2">Category</th>
                          <th className="py-2">Qty Sold</th>
                          <th className="py-2 text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-200">
                        {report.categoryBreakdown.map((row) => (
                          <tr key={row.category}>
                            <td className="py-2.5 font-medium text-espresso-900">
                              {row.category}
                            </td>
                            <td className="py-2.5 text-espresso-700">{row.quantitySold}</td>
                            <td className="py-2.5 text-right font-bold text-gold-700">
                              {formatCurrency(row.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
};

export default AdminReportsPage;
