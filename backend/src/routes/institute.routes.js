import express from 'express';
import {
  getInstitutes,
  getInstituteFilterCounts,
  resolveInstituteDirectory,
  getInstituteBySlug,
  createInstitute,
  updateInstitute,
  deleteInstitute,
  bulkActionInstitutes,
  getMyInstitutes,
  verifyInstitutePayment,
  claimInstituteProfile,
  updateInstitutePlan,
} from '../controllers/institute.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';
import instituteReviewRoutes from './instituteReview.routes.js';

const router = express.Router();
const INSTITUTE_CACHE_PATTERNS = ['institute*', 'search*'];

// Nested reviews route: /apis/v1/institutes/:instituteId/reviews
router.use('/:instituteId/reviews', instituteReviewRoutes);

router.get('/my-listings', optionalAuth, getMyInstitutes);
router.get('/filter-counts', optionalAuth, cacheResponse(180), getInstituteFilterCounts);
router.get('/directory-resolve', optionalAuth, resolveInstituteDirectory);
router.post('/verify-payment', optionalAuth, invalidateCache(...INSTITUTE_CACHE_PATTERNS), verifyInstitutePayment);
router.post('/claim', optionalAuth, claimInstituteProfile);

router.post('/bulk', optionalAuth, invalidateCache(...INSTITUTE_CACHE_PATTERNS), bulkActionInstitutes);
router.patch('/:id/plan', optionalAuth, invalidateCache(...INSTITUTE_CACHE_PATTERNS), updateInstitutePlan);
const cacheInstituteList = cacheResponse(180);
const conditionalInstituteCache = (req, res, next) => {
  const sortBy = req.query.sortBy || req.query.sort || 'latest';
  if ((sortBy === 'latest' || req.query.paidFirst === 'true') && !req.query.seed) {
    return next();
  }
  return cacheInstituteList(req, res, next);
};

router.route('/')
  .get(optionalAuth, conditionalInstituteCache, getInstitutes)
  .post(optionalAuth, invalidateCache(...INSTITUTE_CACHE_PATTERNS), createInstitute);

router.route('/:slug')
  .get(optionalAuth, cacheResponse(180), getInstituteBySlug)
  .put(optionalAuth, invalidateCache(...INSTITUTE_CACHE_PATTERNS), updateInstitute)
  .delete(optionalAuth, invalidateCache(...INSTITUTE_CACHE_PATTERNS), deleteInstitute);

export default router;
