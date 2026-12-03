import { Link, NavLink, Outlet } from 'react-router-dom';
import { QrCode, UtensilsCrossed, MessageSquare, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PublicLayout = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-cream-100">
      <header className="bg-cream-50/95 backdrop-blur-sm border-b border-cream-300 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center shadow-sm">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold text-espresso-900 font-serif block leading-none">
                Smart Table QR
              </span>
              <span className="text-[11px] font-medium text-espresso-500">
                Fine Dining & Kitchen System
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <NavLink
              to="/menu?tableId=1"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-50 text-gold-700 border border-gold-300'
                    : 'text-espresso-700 hover:bg-cream-200 hover:text-espresso-900'
                }`
              }
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span className="hidden sm:inline">Digital Menu</span>
            </NavLink>

            <NavLink
              to="/reviews"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-50 text-gold-700 border border-gold-300'
                    : 'text-espresso-700 hover:bg-cream-200 hover:text-espresso-900'
                }`
              }
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Reviews</span>
            </NavLink>

            <Link
              to={
                isAuthenticated
                  ? user?.role === 'kitchen'
                    ? '/kitchen'
                    : '/admin/dashboard'
                  : '/login'
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-espresso-900 text-cream-50 hover:bg-espresso-800 border border-gold-500/40 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-gold-300" />
              <span>{isAuthenticated ? 'Dashboard' : 'Staff Login'}</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-cream-50 border-t border-cream-300 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-espresso-600">
          <p className="font-medium text-espresso-800">
            Smart Table QR – Restaurant Management System
          </p>
          <p>Scan your table QR code to browse the menu and order directly to our kitchen.</p>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
