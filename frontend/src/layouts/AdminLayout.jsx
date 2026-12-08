import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  QrCode,
  UtensilsCrossed,
  ClipboardList,
  MessageSquareHeart,
  Users,
  ChefHat,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/tables', label: 'Tables & QR Codes', icon: QrCode },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/staff', label: 'Kitchen Staff', icon: ChefHat },
  { to: '/admin/reviews', label: 'Customer Reviews', icon: MessageSquareHeart },
  { to: '/admin/reports', label: 'Sales Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { adminUser, logoutPortal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutPortal('admin');
    showToast('Signed out from Admin Portal.', 'info');
    navigate('/admin/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-espresso-900 text-cream-100 border-r border-espresso-800">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-espresso-800">
        <Link to="/admin/dashboard" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-espresso-950 flex items-center justify-center shadow-sm">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-cream-50 font-serif leading-tight">
              Smart Table QR
            </p>
            <p className="text-[11px] font-medium text-gold-300">Admin Executive Portal</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-cream-200 hover:bg-espresso-800"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-400/40'
                    : 'text-cream-200/80 hover:bg-espresso-800 hover:text-cream-50'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-espresso-800">
          <Link
            to="/table/1"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-cream-200/80 hover:bg-espresso-800 hover:text-cream-50 transition-colors"
          >
            <span>Preview Customer QR</span>
            <ExternalLink className="w-4 h-4 text-gold-400" />
          </Link>
        </div>
      </nav>

      {/* User Footer */}
      <div className="p-4 border-t border-espresso-800 bg-espresso-950/60">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-cream-50 truncate">
              {adminUser?.name || 'Admin'}
            </p>
            <p className="text-xs text-cream-200/60 truncate">{adminUser?.email}</p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-gold-500 text-espresso-950 shrink-0">
            Admin
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-200 bg-rose-950/50 border border-rose-500/30 hover:bg-rose-900/60 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream-100 flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-espresso-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-50">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-cream-50/95 backdrop-blur-sm border-b border-cream-300 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-espresso-700 hover:bg-cream-200"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-espresso-700 hidden sm:inline">
              Restaurant Management & Analytics
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="text-xs sm:text-sm font-medium text-espresso-700 hover:text-espresso-900 px-3 py-1.5 rounded-xl hover:bg-cream-200 transition-colors"
            >
              Portal Home
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
