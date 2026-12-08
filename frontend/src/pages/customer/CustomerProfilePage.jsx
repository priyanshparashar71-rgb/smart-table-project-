import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, LogOut, Loader2, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { updateCustomerProfile } from '../../services/customerService';
import { getErrorMessage } from '../../utils/formatters';

const CustomerProfilePage = () => {
  const { customerUser, updateCustomerUser, logoutPortal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(customerUser?.name || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateCustomerProfile({
        name: name.trim(),
        phone: phone.trim(),
      });
      updateCustomerUser(res.user);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logoutPortal('customer');
    showToast('Signed out of Customer Portal.', 'info');
    navigate('/customer/login');
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif text-espresso-900">Customer Profile</h1>
        <p className="text-sm text-espresso-600">Manage your personal dining profile</p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-cream-50 rounded-2xl border border-cream-300 p-6 space-y-4 shadow-sm"
      >
        <div>
          <label className="block text-sm font-medium text-espresso-800 mb-1">Full Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-espresso-800 mb-1">Email</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              disabled
              value={customerUser?.email || ''}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-cream-200/60 text-sm text-espresso-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-espresso-800 mb-1">Phone</label>
          <div className="relative">
            <Phone className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Profile</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-sm font-semibold"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CustomerProfilePage;
