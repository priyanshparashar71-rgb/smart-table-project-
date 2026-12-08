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
  RefreshCw,
  FolderArchive,
  AlertTriangle,
  Power,
} from 'lucide-react';
import {
  getTables,
  createTable,
  updateTable,
  deleteTable,
  downloadSingleTableQR,
  generateAllTableQRs,
  downloadAllTableQRsZip,
} from '../../services/tableService';
import { getAdminSettings } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { getErrorMessage } from '../../utils/formatters';

const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved', 'Unavailable'];

const initialForm = {
  tableNumber: '',
  name: '',
  capacity: '4',
  location: 'Main Hall',
  status: 'Available',
  isActive: true,
  regenerateQr: false,
};

const triggerBlobDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const TablesPage = () => {
  const [tables, setTables] = useState([]);
  const [restaurantName, setRestaurantName] = useState('Smart Table QR Bistro');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [bulkDownloading, setBulkDownloading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const [printMode, setPrintMode] = useState(null); // { mode: 'single' | 'bulk', tables: [] }

  const { showToast } = useToast();

  const loadTables = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tblRes, settingsRes] = await Promise.all([
        getTables(),
        getAdminSettings().catch(() => ({ data: {} })),
      ]);
      setTables(tblRes.data || []);
      if (settingsRes?.data?.restaurantName) {
        setRestaurantName(settingsRes.data.restaurantName);
      }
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
      isActive: true,
      regenerateQr: false,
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
      isActive: table.isActive !== false,
      regenerateQr: false,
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
        isActive: form.isActive,
      };

      if (editingTable) {
        payload.regenerateQr = Boolean(form.regenerateQr);
        const res = await updateTable(editingTable._id, payload);
        showToast(res.message || `Table ${payload.tableNumber} updated.`, 'success');
      } else {
        await createTable(payload);
        showToast(`Table ${payload.tableNumber} created with unique QR code!`, 'success');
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
      const res = await updateTable(table._id, { status });
      showToast(`Table #${table.tableNumber} status updated to ${status}.`, 'success');
      setTables((prev) =>
        prev.map((t) => (t._id === table._id ? res.data : t))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update table status.'), 'error');
    }
  };

  const handleToggleAvailability = async (table) => {
    const nextActive = table.isActive === false ? true : false;
    try {
      const res = await updateTable(table._id, { isActive: nextActive });
      showToast(
        `Table #${table.tableNumber} is now ${nextActive ? 'Available for QR Ordering' : 'Unavailable'}.`,
        'info'
      );
      setTables((prev) =>
        prev.map((t) => (t._id === table._id ? res.data : t))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to toggle availability.'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteTable(deleteTarget._id);
      showToast(res.message || `Table #${deleteTarget.tableNumber} deleted.`, 'info');
      setTables((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete table.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadQR = async (table) => {
    setDownloadingId(table._id);
    try {
      const blob = await downloadSingleTableQR(table._id);
      triggerBlobDownload(blob, `Table-${table.tableNumber}-QR.png`);
      showToast(`Downloaded branded QR PNG for Table #${table.tableNumber}`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to download QR code.'), 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePrintSingle = (table) => {
    setPrintMode({ mode: 'single', tables: [table] });
    setTimeout(() => window.print(), 150);
  };

  const handlePrintAll = () => {
    if (!tables.length) return;
    setPrintMode({ mode: 'bulk', tables });
    setTimeout(() => window.print(), 150);
  };

  const handleBulkGenerate = async () => {
    setBulkGenerating(true);
    try {
      const res = await generateAllTableQRs();
      setTables(res.data || []);
      showToast(res.message || 'All table QR codes verified.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to generate bulk QR codes.'), 'error');
    } finally {
      setBulkGenerating(false);
    }
  };

  const handleBulkDownloadZip = async () => {
    setBulkDownloading(true);
    try {
      const blob = await downloadAllTableQRsZip();
      triggerBlobDownload(blob, 'smart-table-qr-codes.zip');
      showToast('Downloaded all table QR codes as ZIP!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to download ZIP archive.'), 'error');
    } finally {
      setBulkDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Bulk QR Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            QR Code & Table Management
          </h1>
          <p className="text-sm text-espresso-600">
            Every table has a permanent unique QR token linking directly to its menu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleBulkGenerate}
            disabled={bulkGenerating || !tables.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 disabled:opacity-50 text-espresso-800 text-xs sm:text-sm font-semibold transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-gold-600 ${bulkGenerating ? 'animate-spin' : ''}`} />
            <span>Generate All QRs</span>
          </button>

          <button
            type="button"
            onClick={handleBulkDownloadZip}
            disabled={bulkDownloading || !tables.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 disabled:opacity-50 text-espresso-800 text-xs sm:text-sm font-semibold transition-colors"
          >
            {bulkDownloading ? (
              <Loader2 className="w-4 h-4 animate-spin text-gold-600" />
            ) : (
              <FolderArchive className="w-4 h-4 text-gold-600" />
            )}
            <span>Download All (ZIP)</span>
          </button>

          <button
            type="button"
            onClick={handlePrintAll}
            disabled={!tables.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-cream-50 border border-cream-300 hover:bg-cream-200 disabled:opacity-50 text-espresso-800 text-xs sm:text-sm font-semibold transition-colors"
          >
            <Printer className="w-4 h-4 text-espresso-700" />
            <span>Print All</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Table</span>
          </button>
        </div>
      </div>

      {/* Print-Only Layout (Single Table Tent OR Multi-Table Grid) */}
      {printMode && (
        <div className="hidden print-only bg-white p-6">
          <div
            className={
              printMode.mode === 'single'
                ? 'max-w-md mx-auto pt-8'
                : 'grid grid-cols-2 gap-6'
            }
          >
            {printMode.tables.map((tbl) => (
              <div
                key={tbl._id}
                className="border-2 border-espresso-900 rounded-3xl p-6 text-center space-y-3 break-inside-avoid bg-white"
              >
                <p className="text-xs font-bold uppercase tracking-widest text-gold-700">
                  {restaurantName}
                </p>
                <h2 className="text-3xl font-extrabold font-serif text-espresso-900">
                  Table #{tbl.tableNumber}
                </h2>
                <p className="text-xs text-espresso-600">
                  {tbl.location} • Scan with Phone Camera to Order
                </p>
                <img
                  src={tbl.qrCodeDataUrl}
                  alt={`Table ${tbl.tableNumber} QR`}
                  className={
                    printMode.mode === 'single' ? 'w-64 h-64 mx-auto' : 'w-44 h-44 mx-auto'
                  }
                />
                <p className="text-[11px] font-semibold text-espresso-700">
                  Token: {tbl.tableToken}
                </p>
                <p className="text-[10px] text-espresso-500 break-all">{tbl.qrCodeUrl}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading tables and QR codes..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm no-print">
          {error}
        </div>
      ) : !tables.length ? (
        <div className="no-print">
          <EmptyState
            icon={QrCode}
            title="No tables configured"
            description="Add your first restaurant table to automatically generate a unique QR code."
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
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6 no-print">
          {tables.map((table) => {
            const isActive = table.isActive !== false && table.status !== 'Unavailable';
            const tokenOrNum = table.tableToken || table.tableNumber;

            return (
              <div
                key={table._id}
                className={`bg-cream-50 rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-sm ${
                  isActive ? 'border-cream-300' : 'border-rose-200 bg-rose-50/30'
                }`}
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
                <div className="bg-cream-100 rounded-xl border border-cream-300 p-4 flex flex-col items-center gap-2">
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

                  {table.tableToken && (
                    <span className="px-2.5 py-0.5 rounded-md bg-white border border-cream-300 text-[11px] font-mono font-semibold text-espresso-700">
                      {table.tableToken}
                    </span>
                  )}

                  <a
                    href={`/table/${tokenOrNum}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:text-gold-600 max-w-full truncate"
                    title={table.qrCodeUrl}
                  >
                    <span className="truncate">/table/{tokenOrNum}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>

                {/* Availability & Status Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(table)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    }`}
                    title="Toggle whether QR ordering is enabled for this table"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{isActive ? 'QR Active' : 'Unavailable'}</span>
                  </button>

                  <select
                    value={table.status}
                    onChange={(e) => handleQuickStatus(table, e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-cream-300 text-xs font-semibold text-espresso-900 bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
                    aria-label={`Table ${table.tableNumber} status`}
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
                    disabled={downloadingId === table._id}
                    className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-espresso-800 text-[11px] font-semibold transition-colors border border-cream-300 disabled:opacity-60"
                    title="Download high-res branded QR PNG"
                  >
                    {downloadingId === table._id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-gold-600" />
                    ) : (
                      <Download className="w-4 h-4 text-gold-600" />
                    )}
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintSingle(table)}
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
                    onClick={() => setDeleteTarget(table)}
                    className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition-colors border border-rose-200"
                    title="Delete Table"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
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
                onChange={(e) => {
                  const nextStatus = e.target.value;
                  setForm((p) => ({
                    ...p,
                    status: nextStatus,
                    isActive: nextStatus !== 'Unavailable',
                  }));
                }}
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

          <div className="space-y-2 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-espresso-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => {
                  const active = e.target.checked;
                  setForm((p) => ({
                    ...p,
                    isActive: active,
                    status: active
                      ? p.status === 'Unavailable'
                        ? 'Available'
                        : p.status
                      : 'Unavailable',
                  }));
                }}
                className="rounded text-gold-600 focus:ring-gold-400"
              />
              <span>Table active for QR ordering</span>
            </label>

            {editingTable && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <label className="inline-flex items-start gap-2 text-xs font-medium text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.regenerateQr}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, regenerateQr: e.target.checked }))
                    }
                    className="rounded text-amber-600 focus:ring-amber-400 mt-0.5"
                  />
                  <span>
                    <strong>Regenerate QR Token</strong> — creates a brand-new unique token and
                    immediately invalidates the previous printed QR code. Leave unchecked to keep
                    existing printed QR codes working.
                  </span>
                </label>
              </div>
            )}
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

      {/* Safe Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete Table #${deleteTarget?.tableNumber}?`}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">This will permanently disable this table's QR code.</p>
              <p className="text-xs mt-1">
                Customers scanning <code>{deleteTarget?.tableToken}</code> will see an unavailable
                notice. Existing historical orders for Table #{deleteTarget?.tableNumber} will be
                safely preserved.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Confirm Delete</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TablesPage;
