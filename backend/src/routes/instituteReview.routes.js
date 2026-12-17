import express from 'express';
import {
  createReview,
  getInstituteReviews,
  getAllReviews,
  getReviewById,
  updateReview,
  deleteReview,
} from '../controllers/instituteReview.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

// mergeParams: true allows accessing :instituteId from parent router if nested
const router = express.Router({ mergeParams: true });
const REVIEW_CACHE_PATTERNS = ['institute*'];

// Handles both /apis/v1/institutes/:instituteId/reviews and /apis/v1/institute-reviews
router
  .route('/')
  .get(optionalAuth, (req, res, next) => {
    // If instituteId or slug is present, route to getInstituteReviews
    if (req.params.instituteId || req.query.instituteId || req.query.institute) {
      return getInstituteReviews(req, res, next);
    }
    return getAllReviews(req, res, next);
  })
  .post(optionalAuth, invalidateCache(...REVIEW_CACHE_PATTERNS), createReview);

router
  .route('/:id')
  .get(optionalAuth, getReviewById)
  .put(optionalAuth, invalidateCache(...REVIEW_CACHE_PATTERNS), updateReview)
  .patch(optionalAuth, invalidateCache(...REVIEW_CACHE_PATTERNS), updateReview)
  .delete(optionalAuth, invalidateCache(...REVIEW_CACHE_PATTERNS), deleteReview);

export default router;

