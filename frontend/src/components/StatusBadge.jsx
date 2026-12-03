const STATUS_STYLES = {
  // Order statuses
  Pending: 'bg-gold-50 text-gold-700 border-gold-300',
  Accepted: 'bg-sky-50 text-sky-800 border-sky-200',
  Preparing: 'bg-amber-50 text-amber-800 border-amber-300',
  Ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Served: 'bg-cream-200 text-espresso-700 border-cream-300',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',

  // Table statuses
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Occupied: 'bg-rose-50 text-rose-700 border-rose-200',
  Reserved: 'bg-gold-50 text-gold-700 border-gold-300',
};

const StatusBadge = ({ status }) => {
  const cls = STATUS_STYLES[status] || 'bg-cream-200 text-espresso-700 border-cream-300';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
