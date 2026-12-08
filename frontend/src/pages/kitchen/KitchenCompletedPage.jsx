import KitchenBoard from './KitchenBoard';

const KitchenCompletedPage = () => {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold font-serif text-cream-50">
          Ready & Completed Orders
        </h2>
        <p className="text-sm text-cream-200/70">
          Orders marked Ready for pickup and orders already Served
        </p>
      </div>

      <KitchenBoard
        statusFilter="Completed"
        emptyTitle="No completed orders yet"
        emptyDescription="Orders marked Ready or Served will appear here."
      />
    </div>
  );
};

export default KitchenCompletedPage;
