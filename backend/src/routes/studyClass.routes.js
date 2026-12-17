import express from 'express';
import {
  getClasses,
  getClassByIdOrSlug,
  createClass,
  updateClass,
  deleteClass,
  bulkActionClasses,
} from '../controllers/studyClass.controller.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

const router = express.Router();

const CLASS_CACHE_PATTERNS = ['class*', 'topic*', 'subject*', 'search*'];

router.post('/bulk', invalidateCache(...CLASS_CACHE_PATTERNS), bulkActionClasses);
router
  .route('/')
  .get(cacheResponse(1800), getClasses)
  .post(invalidateCache(...CLASS_CACHE_PATTERNS), createClass);
router
  .route('/:id')
  .get(cacheResponse(1800), getClassByIdOrSlug)
  .put(invalidateCache(...CLASS_CACHE_PATTERNS), updateClass)
  .delete(invalidateCache(...CLASS_CACHE_PATTERNS), deleteClass);

export default router;

