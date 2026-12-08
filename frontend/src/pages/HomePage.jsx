import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  QrCode,
  UtensilsCrossed,
  ChefHat,
  ShieldCheck,
  ArrowRight,
  Star,
  Clock,
  MapPin,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { getReviews } from '../services/reviewService';
import { getPublicSettings } from '../services/customerService';
import StarRating from '../components/StarRating';
import { formatTimeAgo } from '../utils/formatters';

const HomePage = () => {
  const [tableInput, setTableInput] = useState('1');
  const [restaurantInfo, setRestaurantInfo] = useState(null);
  const [reviewsData, setReviewsData] = useState({
    stats: { averageRating: 0, totalReviews: 0 },
    data: [],
  });
  const [loadingReviews, setLoadingReviews] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getPublicSettings()
      .then((res) => setRestaurantInfo(res.data))
      .catch(() => {});

    getReviews({ limit: 3 })
      .then((res) => setReviewsData({ stats: res.stats, data: res.data || [] }))
      .catch(() => {})
      .finally(() => setLoadingReviews(false));
  }, []);

  const handleOpenTableQR = (e) => {
    e.preventDefault();
    const num = Number(tableInput);
    if (Number.isInteger(num) && num >= 1) {
      navigate(`/table/${num}`);
    }
  };

  const restaurantName = restaurantInfo?.restaurantName || 'Smart Table QR Bistro';

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      {/* Top Gateway Bar */}
      <header className="bg-cream-50/95 backdrop-blur-sm border-b border-cream-300 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-white flex items-center justify-center shadow-sm">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold text-espresso-900 font-serif block leading-none">
                {restaurantName}
              </span>
              <span className="text-[11px] font-medium text-espresso-500">
                {restaurantInfo?.tagline || 'Fine Dining & Contactless Table Ordering'}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/customer/login"
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-espresso-800 hover:bg-cream-200 transition-colors"
            >
              Customer Sign In
            </Link>
            <Link
              to="/table/1"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gold-500 hover:bg-gold-600 text-white shadow-sm transition-colors"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Order Now</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
        {/* Hero */}
        <section className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold-50 border border-gold-300 text-gold-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-gold-500" />
              <span>Three Dedicated Role-Based Portals</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold font-serif text-espresso-900 leading-[1.15]">
              Seamless Table QR Dining,{' '}
              <span className="text-gold-600">Tailored for Every Role</span>
            </h1>

            <p className="text-base sm:text-lg text-espresso-600 max-w-2xl leading-relaxed">
              Experience contactless QR menu ordering for guests, a focused real-time ticket board
              for kitchen chefs, and an executive analytics console for restaurant administrators.
            </p>

            {/* Quick Table QR Simulator */}
            <form
              onSubmit={handleOpenTableQR}
              className="bg-cream-50 p-2.5 rounded-2xl border border-cream-300 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-lg"
            >
              <div className="flex items-center gap-2.5 flex-1 px-2.5">
                <QrCode className="w-5 h-5 text-gold-600 shrink-0" />
                <label
                  htmlFor="qrTableInput"
                  className="text-sm font-semibold text-espresso-800 whitespace-nowrap"
                >
                  Simulate Table QR #
                </label>
                <input
                  id="qrTableInput"
                  type="number"
                  min="1"
                  value={tableInput}
                  onChange={(e) => setTableInput(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Open Table Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Restaurant Details Card */}
          <div className="lg:col-span-5">
            <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 shadow-sm space-y-4">
              <div className="border-b border-cream-200 pb-3">
                <h2 className="text-lg font-bold font-serif text-espresso-900">
                  {restaurantName}
                </h2>
                <p className="text-xs text-espresso-600 mt-0.5">
                  {restaurantInfo?.tagline || 'Fine Dining & Contactless Table Ordering'}
                </p>
              </div>
              <div className="space-y-3 text-sm text-espresso-700">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                  <span>
                    {restaurantInfo?.address || '101 Heritage Boulevard, Connaught Place'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                  <span>{restaurantInfo?.openingHours || '11:00 AM – 11:30 PM (Daily)'}</span>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-cream-200">
                  <Star className="w-4 h-4 fill-gold-400 text-gold-500" />
                  <span className="font-bold text-espresso-900">
                    {reviewsData.stats.averageRating || '5.0'} / 5
                  </span>
                  <span className="text-xs text-espresso-500">
                    ({reviewsData.stats.totalReviews} verified guest reviews)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Distinct Portal Cards */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold font-serif text-espresso-900">
              Choose Your Portal
            </h2>
            <p className="text-sm text-espresso-600">
              Separate login experiences, dashboards, and role-based permissions
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Customer Portal */}
            <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 flex flex-col justify-between gap-5 shadow-sm">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gold-50 border border-gold-300 text-gold-600 flex items-center justify-center">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold font-serif text-espresso-900">
                  Customer Portal
                </h3>
                <p className="text-sm text-espresso-600 leading-relaxed">
                  Scan your table QR code, browse dishes, manage your cart, track live orders, view
                  past order history, and submit ratings.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2 border-t border-cream-200">
                <Link
                  to="/customer/login"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-semibold transition-colors"
                >
                  <span>Customer Login</span>
                </Link>
                <Link
                  to="/customer/register"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-cream-300 hover:bg-cream-200 text-espresso-800 text-xs font-semibold transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </Link>
              </div>
            </div>

            {/* Kitchen Staff Portal */}
            <div className="bg-espresso-950 text-cream-50 rounded-2xl border border-espresso-800 p-6 flex flex-col justify-between gap-5 shadow-sm">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gold-500/20 border border-gold-400/40 text-gold-300 flex items-center justify-center">
                  <ChefHat className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold font-serif text-cream-50">
                  Kitchen Staff Portal
                </h3>
                <p className="text-sm text-cream-200/80 leading-relaxed">
                  Dedicated Kitchen Display System (KDS) for chefs to accept incoming tickets, view
                  special instructions, and mark dishes Preparing or Ready.
                </p>
              </div>
              <div className="pt-2 border-t border-espresso-800">
                <Link
                  to="/kitchen/login"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-espresso-950 text-xs font-bold transition-colors"
                >
                  <span>Kitchen Staff Login</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Admin Portal */}
            <div className="bg-espresso-900 text-cream-50 rounded-2xl border border-gold-500/40 p-6 flex flex-col justify-between gap-5 shadow-sm">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gold-500 text-espresso-950 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold font-serif text-cream-50">
                  Admin Portal
                </h3>
                <p className="text-sm text-cream-200/80 leading-relaxed">
                  Full restaurant control: live KPIs, sales reports, menu & category CRUD, QR table
                  generator, customer accounts, kitchen staff credentials, and settings.
                </p>
              </div>
              <div className="pt-2 border-t border-espresso-800">
                <Link
                  to="/admin/login"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cream-50 hover:bg-cream-200 text-espresso-900 text-xs font-bold transition-colors"
                >
                  <span>Admin Portal Login</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Guest Reviews */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold font-serif text-espresso-900">
                Recent Guest Reviews
              </h2>
              <p className="text-sm text-espresso-600">
                {loadingReviews
                  ? 'Loading verified feedback...'
                  : `${reviewsData.stats.averageRating} / 5 average across ${reviewsData.stats.totalReviews} reviews`}
              </p>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-600 hover:text-gold-700"
            >
              <span>View All & Leave a Review</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {!loadingReviews && reviewsData.data.length > 0 && (
            <div className="grid md:grid-cols-3 gap-5">
              {reviewsData.data.map((rev) => (
                <div
                  key={rev._id}
                  className="bg-cream-50 rounded-2xl border border-cream-300 p-5 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <StarRating value={rev.rating} size="sm" readOnly />
                      <span className="text-xs text-espresso-500">
                        {formatTimeAgo(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-espresso-800 leading-relaxed">"{rev.comment}"</p>
                  </div>
                  <div className="pt-3 border-t border-cream-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-espresso-900">{rev.customerName}</span>
                    {rev.tableNumber && (
                      <span className="px-2 py-0.5 rounded-full bg-cream-200 text-espresso-700 font-medium">
                        Table #{rev.tableNumber}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default HomePage;
