import { useCallback, useEffect, useState } from 'react';
import {
  ChefHat,
  Plus,
  KeyRound,
  Trash2,
  Edit2,
  Loader2,
} from 'lucide-react';
import {
  createKitchenStaff,
  deleteKitchenStaff,
  getKitchenStaffList,
  resetKitchenStaffPassword,
  updateKitchenStaff,
} from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

const SHIFTS = ['Morning', 'Evening', 'Night', 'Full Day'];

const AdminStaffPage = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    shift: 'Full Day',
  });
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const { showToast } = useToast();

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getKitchenStaffList();
      setStaff(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load kitchen staff.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const openCreateModal = () => {
    setEditingStaff(null);
    setForm({ name: '', email: '', password: '', phone: '', shift: 'Full Day' });
    setFormOpen(true);
  };

  const openEditModal = (member) => {
    setEditingStaff(member);
    setForm({
      name: member.name,
      email: member.email,
      password: '',
      phone: member.phone || '',
      shift: member.shift || 'Full Day',
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingStaff) {
        await updateKitchenStaff(editingStaff._id, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          shift: form.shift,
        });
        showToast('Kitchen staff details updated.', 'success');
      } else {
        await createKitchenStaff({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          shift: form.shift,
        });
        showToast(`Created kitchen account for ${form.name}.`, 'success');
      }
      setFormOpen(false);
      await loadStaff();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save kitchen staff.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member) => {
    const next = !member.isActive;
    try {
      await updateKitchenStaff(member._id, { isActive: next });
      showToast(
        `${member.name} ${next ? 'activated' : 'deactivated'}.`,
        'info'
      );
      setStaff((prev) =>
        prev.map((m) => (m._id === member._id ? { ...m, isActive: next } : m))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update staff status.'), 'error');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    try {
      await resetKitchenStaffPassword(resetTarget._id, newPassword);
      showToast(`Password updated for ${resetTarget.name}.`, 'success');
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to reset password.'), 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Delete kitchen staff account "${member.name}" (${member.email})?`)) {
      return;
    }
    try {
      await deleteKitchenStaff(member._id);
      showToast('Kitchen staff account deleted.', 'info');
      setStaff((prev) => prev.filter((m) => m._id !== member._id));
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete kitchen staff.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            Kitchen Staff Management
          </h1>
          <p className="text-sm text-espresso-600">
            Create individual kitchen staff logins, activate/deactivate accounts, and reset
            passwords
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Kitchen Staff</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading kitchen staff..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : !staff.length ? (
        <EmptyState
          icon={ChefHat}
          title="No kitchen staff accounts"
          description="Create individual login credentials for your kitchen chefs."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-gold-500 text-white text-sm font-semibold"
            >
              Create First Kitchen Account
            </button>
          }
        />
      ) : (
        <div className="bg-cream-50 rounded-2xl border border-cream-300 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-200/70 border-b border-cream-300 text-[11px] font-semibold uppercase tracking-wider text-espresso-700">
                  <th className="py-3.5 px-4">Staff Member</th>
                  <th className="py-3.5 px-4">Shift</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">Last Login</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 text-sm bg-white">
                {staff.map((member) => (
                  <tr key={member._id} className="hover:bg-cream-100/60">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-espresso-900">{member.name}</p>
                      <p className="text-xs text-espresso-500">{member.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-espresso-700">
                      {member.shift || 'Full Day'}
                    </td>
                    <td className="py-3.5 px-4 text-espresso-700">
                      {member.phone || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-espresso-500">
                      {member.lastLogin ? formatDateTime(member.lastLogin) : 'Never'}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(member)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          member.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {member.isActive ? '● Active' : '○ Inactive'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          className="p-2 rounded-lg bg-cream-100 border border-cream-300 text-espresso-700 hover:text-gold-700"
                          title="Edit Staff"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(member);
                            setNewPassword('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gold-50 border border-gold-300 text-gold-700 text-xs font-semibold hover:bg-gold-100"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Reset PW</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(member)}
                          className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100"
                          title="Delete Staff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Kitchen Staff Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStaff ? `Edit ${editingStaff.name}` : 'Create Kitchen Staff Account'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Full Name *</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Chef Vikram"
              className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>

          {!editingStaff && (
            <>
              <div>
                <label className="block text-sm font-medium text-espresso-800 mb-1">
                  Staff Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="chef.vikram@smarttableqr.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-espresso-800 mb-1">
                  Initial Password * (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Assign unique password"
                  className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">Shift</label>
              <select
                value={form.shift}
                onChange={(e) => setForm((p) => ({ ...p, shift: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso-800 mb-1">
                Phone (Optional)
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 ..."
                className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingStaff ? 'Update Staff' : 'Create Account'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={resetTarget ? `Reset Password • ${resetTarget.name}` : ''}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <p className="text-xs text-espresso-600">
            Assign a new password for <strong>{resetTarget?.email}</strong>.
          </p>
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">
              New Password * (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full px-3.5 py-2 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="px-4 py-2 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resetting}
              className="px-5 py-2 rounded-xl bg-espresso-900 text-gold-200 text-sm font-semibold inline-flex items-center gap-2"
            >
              {resetting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Update Password</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminStaffPage;
