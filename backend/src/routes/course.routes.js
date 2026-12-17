import express from 'express';
import {
  getCourses,
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  bulkActionCourses,
  getCourseDirectoryPages,
  getCoursePagesByCourseId,
  getCourseDirectoryPageById,
  upsertCourseDirectoryPage,
  updateCourseDirectoryPage,
  deleteCourseDirectoryPage,
  bulkActionCourseDirectoryPages,
} from '../controllers/course.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import { invalidateCache } from '../middlewares/cache.middleware.js';

const router = express.Router();
const COURSE_CACHE_PATTERNS = ['course*', 'institute*', 'search*'];

router.get('/all', optionalAuth, getAllCourses);
router.post('/bulk', invalidateCache(...COURSE_CACHE_PATTERNS), bulkActionCourses);

// Dynamic scoped course directory pages (Country / State / City)
router.get('/pages', optionalAuth, getCourseDirectoryPages);
router.post('/pages', optionalAuth, invalidateCache(...COURSE_CACHE_PATTERNS), upsertCourseDirectoryPage);
router.post('/pages/bulk', optionalAuth, invalidateCache(...COURSE_CACHE_PATTERNS), bulkActionCourseDirectoryPages);
router.get('/pages/:pageId', optionalAuth, getCourseDirectoryPageById);
router.put('/pages/:pageId', optionalAuth, invalidateCache(...COURSE_CACHE_PATTERNS), updateCourseDirectoryPage);
router.delete('/pages/:pageId', optionalAuth, invalidateCache(...COURSE_CACHE_PATTERNS), deleteCourseDirectoryPage);

router.get('/:id/pages', optionalAuth, getCoursePagesByCourseId);

router
  .route('/')
  .get(optionalAuth, getCourses)
  .post(optionalAuth, invalidateCache(...COURSE_CACHE_PATTERNS), createCourse);

router
  .route('/:id')
  .get(optionalAuth, getCourseById)
  .put(invalidateCache(...COURSE_CACHE_PATTERNS), updateCourse)
  .delete(invalidateCache(...COURSE_CACHE_PATTERNS), deleteCourse);

export default router;
