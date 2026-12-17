import express from 'express';
import {
  getSyllabusList,
  getSyllabusBySlug,
  createSyllabus,
  updateSyllabus,
  deleteSyllabus,
  restoreSyllabus,
  bulkActionSyllabus,
  uploadSyllabusPdf,
} from '../controllers/syllabus.controller.js';
import { uploadDocument } from '../middlewares/upload.middleware.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

const router = express.Router();

const SYLLABUS_CACHE_PATTERNS = ['syllabus*', 'search*'];

router.route('/')
  .get(optionalAuth, cacheResponse(300), getSyllabusList)
  .post(optionalAuth, invalidateCache(...SYLLABUS_CACHE_PATTERNS), createSyllabus);

// PDF Document Upload via Multer (Placed before /:slug so it is not treated as a slug parameter)
router.post('/upload-pdf', optionalAuth, uploadDocument.single('file'), uploadSyllabusPdf);

router.post('/bulk', optionalAuth, invalidateCache(...SYLLABUS_CACHE_PATTERNS), bulkActionSyllabus);
router.put('/:id/restore', optionalAuth, invalidateCache(...SYLLABUS_CACHE_PATTERNS), restoreSyllabus);

router.route('/:slug')
  .get(optionalAuth, cacheResponse(300), getSyllabusBySlug);

router.route('/:id')
  .put(optionalAuth, invalidateCache(...SYLLABUS_CACHE_PATTERNS), updateSyllabus)
  .delete(optionalAuth, invalidateCache(...SYLLABUS_CACHE_PATTERNS), deleteSyllabus);

export default router;

