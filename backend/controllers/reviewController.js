const Review = require('../models/Review');

/**
 * POST /api/reviews
 * Public customer review submission.
 */
const createReview = async (req, res, next) => {
  try {
    const { customerName, rating, comment, tableNumber, orderNumber } = req.body;

    if (!customerName || String(customerName).trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your name (at least 2 characters).',
      });
    }

    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a whole number between 1 and 5.',
      });
    }

    if (!comment || String(comment).trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Please write feedback (at least 3 characters).',
      });
    }

    let parsedTable = null;
    if (tableNumber !== undefined && tableNumber !== null && tableNumber !== '') {
      const t = Number(tableNumber);
      if (!Number.isInteger(t) || t < 1) {
        return res.status(400).json({
          success: false,
          message: 'Table number must be a positive whole number.',
        });
      }
      parsedTable = t;
    }

    const review = await Review.create({
      customerName: String(customerName).trim(),
      rating: numRating,
      comment: String(comment).trim(),
      tableNumber: parsedTable,
      orderNumber: orderNumber ? String(orderNumber).trim() : '',
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reviews
 * Public & Admin endpoint returning reviews, average rating, total count, and breakdown.
 */
const getReviews = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.rating) {
      const r = Number(req.query.rating);
      if (Number.isInteger(r) && r >= 1 && r <= 5) {
        filter.rating = r;
      }
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);

    const [reviews, summaryAgg] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).limit(limit),
      Review.aggregate([
        {
          $group: {
            _id: '$rating',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let totalReviews = 0;
    let ratingSum = 0;

    for (const row of summaryAgg) {
      if (row._id >= 1 && row._id <= 5) {
        distribution[row._id] = row.count;
        totalReviews += row.count;
        ratingSum += row._id * row.count;
      }
    }

    const averageRating = totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0;

    res.json({
      success: true,
      stats: {
        averageRating,
        totalReviews,
        distribution,
      },
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReview, getReviews };
