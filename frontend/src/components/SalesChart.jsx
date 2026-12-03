import { formatCurrency } from '../utils/formatters';

/**
 * Responsive sales overview bar chart rendered directly from MongoDB revenue data.
 */
const SalesChart = ({ data = [] }) => {
  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-espresso-500">
        No sales data available for this period.
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 100);

  return (
    <div className="w-full">
      <div className="h-56 flex items-end gap-2 sm:gap-4 pt-8 pb-1 border-b border-cream-300">
        {data.map((item) => {
          const pct = Math.max((item.revenue / maxRevenue) * 100, item.revenue > 0 ? 8 : 3);
          return (
            <div
              key={item.date}
              className="flex-1 flex flex-col items-center justify-end h-full group relative min-w-0"
            >
              {/* Hover tooltip */}
              <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-2 bg-espresso-900 text-cream-50 text-xs rounded-lg px-2.5 py-1.5 shadow-md whitespace-nowrap z-10 border border-gold-400/30">
                <p className="font-semibold text-gold-300">{formatCurrency(item.revenue)}</p>
                <p className="text-cream-200">{item.orders} orders</p>
              </div>

              {/* Value label */}
              <span className="text-[10px] font-semibold text-espresso-600 mb-1 truncate max-w-full hidden sm:block">
                {item.revenue > 0 ? formatCurrency(item.revenue) : ''}
              </span>

              {/* Bar track with exact proportional height */}
              <div className="w-full max-w-[42px] flex-1 flex items-end">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-t-lg transition-all duration-300 ${
                    item.revenue > 0
                      ? 'bg-gradient-to-t from-gold-600 to-gold-400 group-hover:from-gold-500 group-hover:to-gold-300 shadow-sm'
                      : 'bg-cream-200'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* X-axis labels */}
      <div className="flex items-center gap-2 sm:gap-4 pt-2.5">
        {data.map((item) => (
          <div key={item.date} className="flex-1 text-center min-w-0">
            <span className="text-[11px] font-medium text-espresso-600 truncate block">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SalesChart;
