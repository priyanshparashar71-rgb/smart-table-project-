import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, UtensilsCrossed, Loader2, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

const CustomerLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { loginCustomer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await loginCustomer(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      const from = location.state?.from?.pathname;
      navigate(from || '/customer/menu', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid customer credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCustomer = () => {
    setError('');
    setEmail('customer@smarttableqr.com');
    setPassword('Customer@1234');
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-cream-50 rounded-2xl border border-cream-300 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-espresso-900">Customer Sign In</h1>
          <p className="text-sm text-espresso-600">
            Sign in to view your previous orders, track meals, and save your details
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="custEmail" className="block text-sm font-medium text-espresso-800 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="custEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="custPassword" className="block text-sm font-medium text-espresso-800 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="custPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-cream-300 bg-white text-sm text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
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

        <div className="space-y-3 pt-2 border-t border-cream-200 text-center">
          <button
            type="button"
            onClick={fillDemoCustomer}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-cream-300 bg-white hover:bg-cream-200 text-xs font-semibold text-espresso-800 transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-gold-600" />
            <span>Fill Demo Customer Account</span>
          </button>

          <p className="text-xs text-espresso-600">
            New here?{' '}
            <Link to="/customer/register" className="font-semibold text-gold-700 hover:underline">
              Create a customer account
            </Link>
          </p>

          <Link
            to="/customer/menu"
            className="inline-block text-xs font-medium text-espresso-500 hover:text-espresso-900"
          >
            Continue browsing menu as QR Guest →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CustomerLoginPage;
