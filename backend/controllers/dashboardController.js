const Order = require('../models/Order');
const { ORDER_STATUSES } = require('../models/Order');
const Table = require('../models/Table');
const Review = require('../models/Review');
const MenuItem = require('../models/MenuItem');

/**
 * GET /api/dashboard/stats
 * Aggregated real-time stats from MongoDB for the Admin Dashboard.
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      orderStatusAgg,
      todayRevenueAgg,
      totalRevenueAgg,
      tableStatusAgg,
      recentOrders,
      reviewStatsAgg,
      totalMenuItems,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startOfToday },
            status: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: '$totalAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' } } },
      ]),
      Table.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .select('orderNumber tableNumber customerName items totalAmount status createdAt'),
      Review.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
      MenuItem.countDocuments(),
    ]);

    const orderStatusOverview = {};
    for (const s of ORDER_STATUSES) {
      orderStatusOverview[s] = 0;
    }
    for (const row of orderStatusAgg) {
      if (row._id in orderStatusOverview) {
        orderStatusOverview[row._id] = row.count;
      }
    }

    const tableCounts = { Available: 0, Occupied: 0, Reserved: 0 };
    for (const row of tableStatusAgg) {
      if (row._id in tableCounts) {
        tableCounts[row._id] = row.count;
      }
    }
    const totalTables =
      tableCounts.Available + tableCounts.Occupied + tableCounts.Reserved;

    const todayRevenue = todayRevenueAgg[0]?.revenue || 0;
    const todayOrdersCount = todayRevenueAgg[0]?.count || 0;
    const totalRevenue = totalRevenueAgg[0]?.revenue || 0;
    const averageRating = reviewStatsAgg[0]?.averageRating
      ? Math.round(reviewStatsAgg[0].averageRating * 10) / 10
      : 0;
    const totalReviews = reviewStatsAgg[0]?.totalReviews || 0;

    res.json({
      success: true,
      data: {
        totalOrders,
        todayOrdersCount,
        todayRevenue: Math.round(todayRevenue * 100) / 100,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalTables,
        availableTables: tableCounts.Available,
        occupiedTables: tableCounts.Occupied,
        reservedTables: tableCounts.Reserved,
        pendingOrders: orderStatusOverview.Pending,
        completedOrders: orderStatusOverview.Served,
        cancelledOrders: orderStatusOverview.Cancelled,
        activeOrders:
          orderStatusOverview.Pending +
          orderStatusOverview.Accepted +
          orderStatusOverview.Preparing +
          orderStatusOverview.Ready,
        orderStatusOverview,
        recentOrders,
        averageRating,
        totalReviews,
        totalMenuItems,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/revenue
 * Daily sales overview over the past N days (default 7).
 */
const getRevenueOverview = async (req, res, next) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 30);

    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - (days - 1));

    const agg = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          status: { $ne: 'Cancelled' },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const byDate = new Map(agg.map((row) => [row._id, row]));
    const series = [];

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const found = byDate.get(isoDate);
      series.push({
        date: isoDate,
        label,
        revenue: found ? Math.round(found.revenue * 100) / 100 : 0,
        orders: found ? found.orders : 0,
      });
    }

    res.json({
      success: true,
      days,
      data: series,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/popular-items
 * Top-selling menu items calculated from non-cancelled orders in MongoDB.
 */
const getPopularItems = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 20);

    const items = await Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          name: { $first: '$items.name' },
          totalOrdered: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { totalOrdered: -1, totalRevenue: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'menuitems',
          localField: '_id',
          foreignField: '_id',
          as: 'menuDetails',
        },
      },
      {
        $unwind: {
          path: '$menuDetails',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          menuItemId: '$_id',
          name: { $ifNull: ['$menuDetails.name', '$name'] },
          category: { $ifNull: ['$menuDetails.category', 'Menu'] },
          price: { $ifNull: ['$menuDetails.price', 0] },
          image: { $ifNull: ['$menuDetails.image', ''] },
          totalOrdered: 1,
          totalRevenue: { $round: ['$totalRevenue', 2] },
        },
      },
    ]);

    res.json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getRevenueOverview,
  getPopularItems,
};
