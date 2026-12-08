import KitchenBoard from './KitchenBoard';

const KitchenDashboardPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold font-serif text-cream-50">
          Kitchen Operations Dashboard
        </h2>
        <p className="text-sm text-cream-200/70">
          Incoming and active tickets update automatically every 5 seconds
        </p>
      </div>
      <KitchenBoard statusFilter="Active" showSummaryCards />
    </div>
  );
};

export default KitchenDashboardPage;
