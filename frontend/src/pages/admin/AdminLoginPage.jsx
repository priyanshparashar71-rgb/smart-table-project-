import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { loginAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await loginAdmin(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      const from = location.state?.from?.pathname;
      navigate(from && from.startsWith('/admin') ? from : '/admin/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid admin credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setError('');
    setEmail('admin@smarttableqr.com');
    setPassword('Admin@1234');
  };

  return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-cream-50 rounded-2xl border border-cream-300 shadow-lg p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-espresso-900 text-gold-300 flex items-center justify-center mx-auto border border-gold-500/40 shadow-sm">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">
            Admin Portal Sign In
          </h1>
          <p className="text-sm text-espresso-600">
            Exclusive access for restaurant administrators & managers
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="adminEmail" className="block text-sm font-medium text-espresso-800 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="adminEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@smarttableqr.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adminPassword" className="block text-sm font-medium text-espresso-800 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="adminPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-gold-200 border border-gold-500/40 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In to Admin Portal</span>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-cream-200 space-y-3 text-center">
          <button
            type="button"
            onClick={fillDemo}
            className="w-full py-2 px-3 rounded-xl border border-cream-300 bg-white hover:bg-cream-200 text-xs font-semibold text-espresso-800 transition-colors"
          >
            Fill Default Admin Demo
          </button>
          <Link to="/" className="block text-xs text-espresso-600 hover:text-espresso-900">
            ← Back to Portal Selection
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
