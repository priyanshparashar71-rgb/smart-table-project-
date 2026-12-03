import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  QrCode,
  Download,
  Printer,
  Edit2,
  Trash2,
  ExternalLink,
  Users,
  MapPin,
  Loader2,
} from 'lucide-react';
import {
  getTables,
  createTable,
  updateTable,
  deleteTable,
} from '../../services/tableService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { getErrorMessage } from '../../utils/formatters';

const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved'];

const initialForm = {
  tableNumber: '',
  name: '',
  capacity: '4',
  location: 'Main Hall',
  status: 'Available',
};

const TablesPage = () => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [printTable, setPrintTable] = useState(null);

  const { showToast } = useToast();

  const loadTables = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTables();
      setTables(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load tables.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const openCreateModal = () => {
    const maxNum = tables.reduce((m, t) => Math.max(m, t.tableNumber), 0);
    setEditingTable(null);
    setForm({
      tableNumber: String(maxNum + 1),
      name: `Table ${maxNum + 1}`,
      capacity: '4',
      location: 'Main Hall',
      status: 'Available',
    });
    setModalOpen(true);
  };

  const openEditModal = (table) => {
    setEditingTable(table);
    setForm({
      tableNumber: String(table.tableNumber),
      name: table.name || `Table ${table.tableNumber}`,
      capacity: String(table.capacity),
      location: table.location || 'Main Hall',
      status: table.status || 'Available',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        tableNumber: Number(form.tableNumber),
        name: form.name.trim(),
        capacity: Number(form.capacity),
        location: form.location.trim(),
        status: form.status,
      };

      if (editingTable) {
        await updateTable(editingTable._id, payload);
        showToast(`Table ${payload.tableNumber} updated.`, 'success');
      } else {
        await createTable(payload);
        showToast(`Table ${payload.tableNumber} created with QR code!`, 'success');
      }

      setModalOpen(false);
      await loadTables();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save table.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (table, status) => {
    try {
      await updateTable(table._id, { status });
      showToast(`Table ${table.tableNumber} marked as ${status}.`, 'success');
      setTables((prev) =>
        prev.map((t) => (t._id === table._id ? { ...t, status } : t))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update table status.'), 'error');
    }
  };

  const handleDelete = async (table) => {
    if (!window.confirm(`Delete Table #${table.tableNumber}? This action cannot be undone.`)) {
      return;
    }
    try {
      await deleteTable(table._id);
      showToast(`Table ${table.tableNumber} deleted.`, 'info');
      setTables((prev) => prev.filter((t) => t._id !== table._id));
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete table.'), 'error');
    }
  };

  const handleDownloadQR = (table) => {
    if (!table.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = table.qrCodeDataUrl;
    link.download = `table-${table.tableNumber}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Downloaded QR code for Table #${table.tableNumber}`, 'success');
  };

  const handlePrintQR = (table) => {
    setPrintTable(table);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            QR Code & Table Management
          </h1>
          <p className="text-sm text-espresso-600">
            Create restaurant tables, generate unique QR codes, and manage seating status
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Table</span>
        </button>
      </div>

      {/* Print-only QR Sheet */}
      {printTable && (
        <div className="hidden print-only fixed inset-0 bg-white p-12 text-center">
          <div className="max-w-md mx-auto border-2 border-espresso-900 rounded-3xl p-8 space-y-5">
            <p className="text-sm font-bold uppercase tracking-widest text-gold-700">
              Smart Table QR
            </p>
            <h2 className="text-4xl font-extrabold font-serif text-espresso-900">
              Table #{printTable.tableNumber}
            </h2>
            <p className="text-sm text-espresso-600">
              {printTable.location} • Scan to view our digital menu & order
            </p>
            <img
              src={printTable.qrCodeDataUrl}
              alt={`Table ${printTable.tableNumber} QR`}
              className="w-64 h-64 mx-auto"
            />
            <p className="text-xs text-espresso-500 break-all">{printTable.qrCodeUrl}</p>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading tables and QR codes..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : !tables.length ? (
        <EmptyState
          icon={QrCode}
          title="No tables configured"
          description="Add your first restaurant table to automatically generate a table-specific QR code."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-gold-500 text-white text-sm font-semibold"
            >
              Add Table 1
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6 no-print">
          {tables.map((table) => (
            <div
              key={table._id}
              className="bg-cream-50 rounded-2xl border border-cream-300 p-5 flex flex-col justify-between gap-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold font-serif text-espresso-900">
                      {table.name || `Table ${table.tableNumber}`}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md bg-cream-200 text-espresso-800 text-xs font-bold">
                      #{table.tableNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-espresso-600 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-gold-600" /> {table.capacity} seats
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gold-600" /> {table.location}
                    </span>
                  </div>
                </div>
                <StatusBadge status={table.status} />
              </div>

              {/* QR Preview (1:1 aspect ratio) */}
              <div className="bg-cream-100 rounded-xl border border-cream-300 p-4 flex flex-col items-center gap-2.5">
                {table.qrCodeDataUrl ? (
                  <img
                    src={table.qrCodeDataUrl}
                    alt={`QR Code for Table ${table.tableNumber}`}
                    className="w-40 aspect-square rounded-xl bg-white p-2 border border-cream-300 shadow-sm"
                  />
                ) : (
                  <div className="w-40 aspect-square flex items-center justify-center text-gold-500">
                    <QrCode className="w-12 h-12" />
                  </div>
                )}
                <a
                  href={`/menu?tableId=${table.tableNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:text-gold-600"
                >
                  <span>/menu?tableId={table.tableNumber}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Status Selector */}
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-espresso-600">Status:</label>
                <select
                  value={table.status}
                  onChange={(e) => handleQuickStatus(table, e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-cream-300 text-xs font-semibold text-espresso-900 bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                >
                  {TABLE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-cream-200">
                <button
                  type="button"
                  onClick={() => handleDownloadQR(table)}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-espresso-800 text-[11px] font-semibold transition-colors border border-cream-300"
                  title="Download QR PNG"
                >
                  <Download className="w-4 h-4 text-gold-600" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintQR(table)}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-espresso-800 text-[11px] font-semibold transition-colors border border-cream-300"
                  title="Print QR Poster"
                >
                  <Printer className="w-4 h-4 text-espresso-700" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(table)}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-espresso-800 text-[11px] font-semibold transition-colors border border-cream-300"
                  title="Edit Table"
                >
                  <Edit2 className="w-4 h-4 text-sky-700" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(table)}
                  className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition-colors border border-rose-200"
                  title="Delete Table"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Table Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTable ? `Edit Table #${editingTable.tableNumber}` : 'Add New Table'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Table Number *
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.tableNumber}
                onChange={(e) => setForm((p) => ({ ...p, tableNumber: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Capacity (Seats) *
              </label>
              <input
                type="number"
                min="1"
                max="30"
                required
                value={form.capacity}
                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Display Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Window Booth 1"
              className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="Main Hall / Patio"
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                {TABLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-700 hover:bg-cream-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingTable ? 'Update Table' : 'Create & Generate QR'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TablesPage;
