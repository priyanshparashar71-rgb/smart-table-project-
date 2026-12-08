import { useState } from 'react';
import KitchenBoard from './KitchenBoard';

const FILTER_TABS = ['Active', 'Pending', 'Accepted', 'Preparing', 'Ready'];

const KitchenOrdersPage = () => {
  const [tab, setTab] = useState('Active');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold font-serif text-cream-50">Active Kitchen Queue</h2>
          <p className="text-sm text-cream-200/70">
            Filter orders by preparation stage
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {FILTER_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-gold-500 text-espresso-950'
                  : 'bg-espresso-800 text-cream-200 hover:bg-espresso-700'
              }`}
            >
              {t === 'Active' ? 'All Active' : t}
            </button>
          ))}
        </div>
      </div>

      <KitchenBoard statusFilter={tab} />
    </div>
  );
};

export default KitchenOrdersPage;
