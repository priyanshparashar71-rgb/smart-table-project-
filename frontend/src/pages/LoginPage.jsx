import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, Mail, QrCode, Loader2, ShieldCheck, ChefHat } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/formatters';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'kitchen') {
        navigate('/kitchen', { replace: true });
      } else {
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    setError('');
    if (role === 'admin') {
      setEmail('admin@smarttableqr.com');
      setPassword('Admin@1234');
    } else {
      setEmail('kitchen@smarttableqr.com');
      setPassword('Kitchen@1234');
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-cream-50 rounded-2xl border border-cream-300 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <QrCode className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Staff Sign In</h1>
          <p className="text-sm text-espresso-600">
            Access the Restaurant Admin Dashboard or Kitchen Display System
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="loginEmail" className="block text-sm font-medium text-espresso-800 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="loginEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@smarttableqr.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="loginPassword" className="block text-sm font-medium text-espresso-800 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="loginPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        {/* Role Quick-Fill */}
        <div className="pt-4 border-t border-cream-200 space-y-2.5">
          <p className="text-xs font-medium text-espresso-500 text-center">
            Quick Fill Seeded Staff Accounts
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-cream-300 bg-white hover:bg-cream-200 text-xs font-semibold text-espresso-800 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-gold-600" />
              <span>Admin Demo</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('kitchen')}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-cream-300 bg-white hover:bg-cream-200 text-xs font-semibold text-espresso-800 transition-colors"
            >
              <ChefHat className="w-3.5 h-3.5 text-espresso-700" />
              <span>Kitchen Demo</span>
            </button>
          </div>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs font-medium text-espresso-600 hover:text-espresso-900">
            ← Back to Restaurant Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
