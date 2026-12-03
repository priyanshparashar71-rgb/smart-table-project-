const express = require('express');
const { createReview, getReviews } = require('../controllers/reviewController');
const { publicSubmissionLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.get('/', getReviews);
router.post('/', publicSubmissionLimiter, createReview);

module.exports = router;
