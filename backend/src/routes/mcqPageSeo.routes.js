import express from 'express';
import {
  getMcqPageSeoByKey,
  listMcqPageSeos,
  upsertMcqPageSeo,
  deleteMcqPageSeo,
} from '../controllers/mcqPageSeo.controller.js';
import { optionalAuth, protect } from '../middlewares/auth.middleware.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

const router = express.Router();

const SEO_CACHE_PATTERNS = ['mcq-page-seo*'];

// Public: Fetch SEO & manual override for public page
router.get('/by-key', optionalAuth, cacheResponse(60), getMcqPageSeoByKey);

// Admin: List all overrides
router.get('/', optionalAuth, listMcqPageSeos);

// Admin: Create or update override
router.post('/', optionalAuth, invalidateCache(...SEO_CACHE_PATTERNS), upsertMcqPageSeo);

// Admin: Delete override
router.delete('/:id', optionalAuth, invalidateCache(...SEO_CACHE_PATTERNS), deleteMcqPageSeo);

export default router;

