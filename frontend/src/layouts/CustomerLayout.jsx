import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  QrCode,
  UtensilsCrossed,
  ShoppingBag,
  ClipboardList,
  MessageSquare,
  User,
  LogIn,
  Info,
  MapPin,
  Phone,
  Clock,
  Mail,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getPublicSettings } from '../services/customerService';
import Modal from '../components/Modal';

const CustomerLayout = () => {
  const { customerUser } = useAuth();
  const { verifiedTable, totalItems } = useCart();
  const [restaurantInfo, setRestaurantInfo] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getPublicSettings()
      .then((res) => setRestaurantInfo(res.data))
      .catch(() => {});
  }, []);

  const restaurantName = restaurantInfo?.restaurantName || 'Smart Table QR Bistro';

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 pb-16 sm:pb-0">
      {/* Top Customer Header */}
      <header className="bg-cream-50/95 backdrop-blur-sm border-b border-cream-300 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center shadow-sm">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-base font-bold text-espresso-900 font-serif block leading-none truncate">
                  {restaurantName}
                </span>
                <span className="text-[11px] font-medium text-espresso-500">
                  Customer Dining Portal
                </span>
              </div>
            </Link>

            {verifiedTable && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gold-50 text-gold-700 border border-gold-300">
                Table #{verifiedTable.tableNumber}
              </span>
            )}
          </div>

          <nav className="hidden sm:flex items-center gap-1.5">
            <NavLink
              to="/customer/menu"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-50 text-gold-700 border border-gold-300'
                    : 'text-espresso-700 hover:bg-cream-200'
                }`
              }
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Menu</span>
            </NavLink>

            <NavLink
              to="/customer/cart"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-50 text-gold-700 border border-gold-300'
                    : 'text-espresso-700 hover:bg-cream-200'
                }`
              }
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              {totalItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-gold-500 text-white">
                  {totalItems}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/customer/orders"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-50 text-gold-700 border border-gold-300'
                    : 'text-espresso-700 hover:bg-cream-200'
                }`
              }
            >
              <ClipboardList className="w-4 h-4" />
              <span>Orders</span>
            </NavLink>

            <NavLink
              to="/reviews"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold-50 text-gold-700 border border-gold-300'
                    : 'text-espresso-700 hover:bg-cream-200'
                }`
              }
            >
              <MessageSquare className="w-4 h-4" />
              <span>Reviews</span>
            </NavLink>

            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="p-2 rounded-xl text-espresso-600 hover:bg-cream-200 hover:text-espresso-900"
              title="Restaurant Information"
            >
              <Info className="w-4 h-4" />
            </button>

            {customerUser ? (
              <Link
                to="/customer/profile"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-espresso-900 text-gold-200 hover:bg-espresso-800 border border-gold-500/40"
              >
                <User className="w-4 h-4" />
                <span>{customerUser.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link
                to="/customer/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-espresso-900 text-cream-50 hover:bg-espresso-800 border border-gold-500/40"
              >
                <LogIn className="w-4 h-4 text-gold-300" />
                <span>Sign In</span>
              </Link>
            )}
          </nav>

          {/* Mobile Info + Account button */}
          <div className="flex sm:hidden items-center gap-1.5">
            {verifiedTable && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gold-50 text-gold-700 border border-gold-300">
                Table #{verifiedTable.tableNumber}
              </span>
            )}
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="p-2 rounded-xl text-espresso-700 hover:bg-cream-200"
              aria-label="Restaurant info"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet context={{ restaurantInfo }} />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-cream-50 border-t border-cream-300 grid grid-cols-4 h-16">
        <NavLink
          to="/customer/menu"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-gold-700' : 'text-espresso-600'
            }`
          }
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span>Menu</span>
        </NavLink>

        <NavLink
          to="/customer/cart"
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-gold-700' : 'text-espresso-600'
            }`
          }
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Cart</span>
          {totalItems > 0 && (
            <span className="absolute top-1.5 right-6 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-gold-500 text-white">
              {totalItems}
            </span>
          )}
        </NavLink>

        <NavLink
          to="/customer/orders"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive ? 'text-gold-700' : 'text-espresso-600'
            }`
          }
        >
          <ClipboardList className="w-5 h-5" />
          <span>Orders</span>
        </NavLink>

        <button
          type="button"
          onClick={() => navigate(customerUser ? '/customer/profile' : '/customer/login')}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-espresso-600"
        >
          <User className="w-5 h-5" />
          <span>{customerUser ? 'Account' : 'Sign In'}</span>
        </button>
      </nav>

      {/* Footer (desktop) */}
      <footer className="hidden sm:block bg-cream-50 border-t border-cream-300 py-5 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-espresso-600">
          <p className="font-semibold text-espresso-800">{restaurantName}</p>
          <div className="flex items-center gap-4">
            {restaurantInfo?.openingHours && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-gold-600" />
                {restaurantInfo.openingHours}
              </span>
            )}
            {restaurantInfo?.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-gold-600" />
                {restaurantInfo.phone}
              </span>
            )}
          </div>
        </div>
      </footer>

      {/* Restaurant Info Modal */}
      <Modal
        isOpen={infoOpen}
        onClose={() => setInfoOpen(false)}
        title={restaurantName}
      >
        <div className="space-y-4 text-sm text-espresso-700">
          {restaurantInfo?.tagline && (
            <p className="text-espresso-600 italic">{restaurantInfo.tagline}</p>
          )}
          <div className="space-y-3 bg-cream-100 rounded-xl p-4 border border-cream-300">
            {restaurantInfo?.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{restaurantInfo.address}</span>
              </div>
            )}
            {restaurantInfo?.openingHours && (
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{restaurantInfo.openingHours}</span>
              </div>
            )}
            {restaurantInfo?.phone && (
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{restaurantInfo.phone}</span>
              </div>
            )}
            {restaurantInfo?.email && (
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{restaurantInfo.email}</span>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CustomerLayout;
