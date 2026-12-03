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
  Sparkles,
} from 'lucide-react';
import { getReviews } from '../services/reviewService';
import StarRating from '../components/StarRating';
import { formatTimeAgo } from '../utils/formatters';

const HomePage = () => {
  const [tableInput, setTableInput] = useState('1');
  const [reviewsData, setReviewsData] = useState({
    stats: { averageRating: 0, totalReviews: 0 },
    data: [],
  });
  const [loadingReviews, setLoadingReviews] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadReviews = async () => {
      try {
        const res = await getReviews({ limit: 3 });
        setReviewsData({ stats: res.stats, data: res.data });
      } catch {
        // Non-blocking on landing page
      } finally {
        setLoadingReviews(false);
      }
    };
    loadReviews();
  }, []);

  const handleOpenTableMenu = (e) => {
    e.preventDefault();
    const num = Number(tableInput);
    if (Number.isInteger(num) && num >= 1) {
      navigate(`/menu?tableId=${num}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Hero Section */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold-50 border border-gold-300 text-gold-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-gold-500" />
            <span>Contactless QR Dining & Real-Time Kitchen System</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold font-serif text-espresso-900 leading-[1.15]">
            Scan, Order, and Track Your Meal{' '}
            <span className="text-gold-600">Straight From Your Table</span>
          </h1>

          <p className="text-base sm:text-lg text-espresso-600 max-w-2xl leading-relaxed">
            Smart Table QR elevates hospitality with table-specific digital menus,
            instant backend-verified ordering, live kitchen display tickets, and unified
            management analytics.
          </p>

          {/* Table Quick Launcher */}
          <form
            onSubmit={handleOpenTableMenu}
            className="bg-cream-50 p-2.5 rounded-2xl border border-cream-300 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-lg"
          >
            <div className="flex items-center gap-2.5 flex-1 px-2.5">
              <QrCode className="w-5 h-5 text-gold-600 shrink-0" />
              <label
                htmlFor="tableNumberInput"
                className="text-sm font-semibold text-espresso-800 whitespace-nowrap"
              >
                Table #
              </label>
              <input
                id="tableNumberInput"
                type="number"
                min="1"
                value={tableInput}
                onChange={(e) => setTableInput(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-cream-300 bg-white text-sm font-semibold text-espresso-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                placeholder="1"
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

          {/* Quick Role Portals */}
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-gold-300" />
              <span>Admin Portal</span>
            </Link>
            <Link
              to="/kitchen"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cream-50 hover:bg-cream-200 text-espresso-900 border border-cream-300 text-sm font-semibold transition-colors"
            >
              <ChefHat className="w-4 h-4 text-gold-600" />
              <span>Kitchen Display (KDS)</span>
            </Link>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cream-50 hover:bg-cream-200 text-espresso-900 border border-cream-300 text-sm font-semibold transition-colors"
            >
              <Star className="w-4 h-4 fill-gold-400 text-gold-500" />
              <span>Guest Reviews</span>
            </Link>
          </div>
        </div>

        {/* Right Feature Summary Card */}
        <div className="lg:col-span-5">
          <div className="bg-cream-50 rounded-2xl border border-cream-300 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3.5">
              <h2 className="text-lg font-bold font-serif text-espresso-900">
                How Smart Table QR Works
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gold-50 text-gold-700 border border-gold-200">
                4 Simple Steps
              </span>
            </div>
            <div className="space-y-4">
              {[
                {
                  icon: QrCode,
                  title: '1. Scan Table QR Code',
                  desc: 'Each table has a unique QR code linking directly to its verified menu URL.',
                },
                {
                  icon: UtensilsCrossed,
                  title: '2. Browse & Place Order',
                  desc: 'Filter dishes by category, adjust cart quantities, and confirm with server-verified pricing.',
                },
                {
                  icon: ChefHat,
                  title: '3. Real-Time Kitchen Ticket',
                  desc: 'Orders appear immediately in the Kitchen Display System and Admin Dashboard.',
                },
                {
                  icon: Clock,
                  title: '4. Live Status Tracking',
                  desc: 'Guests watch their order progress from Pending to Preparing, Ready, and Served.',
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-gold-50 border border-gold-200 text-gold-600 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-espresso-900">{step.title}</h3>
                      <p className="text-xs text-espresso-600 mt-0.5 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews Preview */}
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
    </div>
  );
};

export default HomePage;
