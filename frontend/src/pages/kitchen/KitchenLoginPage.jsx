import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChefHat, Lock, Mail, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

const KitchenLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { loginKitchen } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await loginKitchen(email.trim(), password);
      showToast(`Welcome to KDS, ${user.name}!`, 'success');
      const from = location.state?.from?.pathname;
      navigate(from && from.startsWith('/kitchen') ? from : '/kitchen/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid kitchen staff credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setError('');
    setEmail('kitchen@smarttableqr.com');
    setPassword('Kitchen@1234');
  };

  return (
    <div className="min-h-screen bg-espresso-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-espresso-900 rounded-2xl border border-espresso-800 shadow-xl p-6 sm:p-8 space-y-6 text-cream-50">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 text-espresso-950 flex items-center justify-center mx-auto shadow-sm">
            <ChefHat className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-cream-50">
            Kitchen Staff Portal
          </h1>
          <p className="text-sm text-cream-200/70">
            Sign in with your assigned kitchen credentials to access the KDS
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="kEmail" className="block text-sm font-medium text-cream-200 mb-1.5">
              Kitchen Staff Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gold-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="kEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kitchen@smarttableqr.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-espresso-700 bg-espresso-950 text-sm text-cream-50 placeholder-cream-200/40 focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="kPassword" className="block text-sm font-medium text-cream-200 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gold-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="kPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter kitchen password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-espresso-700 bg-espresso-950 text-sm text-cream-50 placeholder-cream-200/40 focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-gold-500 hover:bg-gold-600 disabled:opacity-60 text-espresso-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Open Kitchen Display</span>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-espresso-800 space-y-3 text-center">
          <button
            type="button"
            onClick={fillDemo}
            className="w-full py-2 px-3 rounded-xl bg-espresso-800 hover:bg-espresso-700 border border-espresso-700 text-xs font-semibold text-gold-300 transition-colors"
          >
            Fill Default Head Chef Demo
          </button>
          <Link to="/" className="block text-xs text-cream-200/60 hover:text-cream-50">
            ← Back to Portal Selection
          </Link>
        </div>
      </div>
    </div>
  );
};

export default KitchenLoginPage;
