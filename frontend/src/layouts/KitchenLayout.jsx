import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ChefHat,
  Flame,
  CheckCircle2,
  LayoutGrid,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const KitchenLayout = () => {
  const { kitchenUser, logoutPortal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutPortal('kitchen');
    showToast('Signed out from Kitchen Portal.', 'info');
    navigate('/kitchen/login');
  };

  return (
    <div className="min-h-screen bg-espresso-950 text-cream-50 flex flex-col">
      {/* KDS Top Header */}
      <header className="bg-espresso-900 border-b border-espresso-800 px-4 sm:px-6 py-3 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-espresso-950 flex items-center justify-center shadow-sm">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold font-serif text-cream-50">
                  Kitchen Display Portal
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Polling
                </span>
              </div>
              <p className="text-xs text-cream-200/70">
                Chef: {kitchenUser?.name || 'Kitchen Staff'}
                {kitchenUser?.shift ? ` • ${kitchenUser.shift} Shift` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1.5">
              <NavLink
                to="/kitchen/dashboard"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-gold-500 text-espresso-950'
                      : 'bg-espresso-800 text-cream-200 hover:bg-espresso-700'
                  }`
                }
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/kitchen/orders"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-gold-500 text-espresso-950'
                      : 'bg-espresso-800 text-cream-200 hover:bg-espresso-700'
                  }`
                }
              >
                <Flame className="w-4 h-4" />
                <span>Active Queue</span>
              </NavLink>

              <NavLink
                to="/kitchen/completed"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-gold-500 text-espresso-950'
                      : 'bg-espresso-800 text-cream-200 hover:bg-espresso-700'
                  }`
                }
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Completed</span>
              </NavLink>
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 text-xs sm:text-sm font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
};

export default KitchenLayout;
