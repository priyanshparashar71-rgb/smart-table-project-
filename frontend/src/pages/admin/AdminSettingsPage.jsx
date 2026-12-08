import { useEffect, useState } from 'react';
import { Save, Loader2, Settings, Globe } from 'lucide-react';
import { getAdminSettings, updateAdminSettings } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { getErrorMessage } from '../../utils/formatters';

const AdminSettingsPage = () => {
  const [form, setForm] = useState({
    restaurantName: '',
    tagline: '',
    address: '',
    phone: '',
    email: '',
    openingHours: '',
    allowGuestOrdering: true,
    deployedFrontendUrl: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    getAdminSettings()
      .then((res) => {
        if (res.data) {
          setForm({
            restaurantName: res.data.restaurantName || '',
            tagline: res.data.tagline || '',
            address: res.data.address || '',
            phone: res.data.phone || '',
            email: res.data.email || '',
            openingHours: res.data.openingHours || '',
            allowGuestOrdering: res.data.allowGuestOrdering !== false,
            deployedFrontendUrl: res.data.deployedFrontendUrl || '',
          });
        }
      })
      .catch((err) => showToast(getErrorMessage(err, 'Failed to load settings.'), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateAdminSettings(form);
      showToast('Settings saved! Table QR codes updated if URL changed.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save settings.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading restaurant settings..." />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gold-50 border border-gold-300 text-gold-700 flex items-center justify-center">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            Restaurant Settings
          </h1>
          <p className="text-sm text-espresso-600">
            Manage restaurant profile, guest ordering policy, and production QR domain
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-cream-50 rounded-2xl border border-cream-300 p-6 space-y-5 shadow-sm"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">
              Restaurant Name *
            </label>
            <input
              type="text"
              required
              value={form.restaurantName}
              onChange={(e) => setForm((p) => ({ ...p, restaurantName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-espresso-800 mb-1">Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-espresso-800 mb-1">
              Opening Hours
            </label>
            <input
              type="text"
              value={form.openingHours}
              onChange={(e) => setForm((p) => ({ ...p, openingHours: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-cream-100 border border-cream-300 space-y-2">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-gold-700" />
            <label className="text-sm font-semibold text-espresso-900">
              Deployed Frontend URL for QR Codes (Optional)
            </label>
          </div>
          <input
            type="url"
            value={form.deployedFrontendUrl}
            onChange={(e) => setForm((p) => ({ ...p, deployedFrontendUrl: e.target.value }))}
            placeholder="https://your-restaurant-domain.com (leave blank to auto-detect)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
          <p className="text-xs text-espresso-600">
            Saving a deployed URL automatically regenerates all table QR codes to point to{' '}
            <code>&lt;url&gt;/table/&lt;tableId&gt;</code>.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm font-medium text-espresso-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.allowGuestOrdering}
            onChange={(e) =>
              setForm((p) => ({ ...p, allowGuestOrdering: e.target.checked }))
            }
            className="rounded text-gold-600 focus:ring-gold-400"
          />
          <span>Allow QR Guest Ordering (without requiring customer login)</span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold shadow-sm"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettingsPage;
