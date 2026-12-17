import express from 'express';
import {
  getGlobalCourseYear,
  updateGlobalCourseYear,
  createCourseGuidePage,
  updateCourseGuidePage,
  getGroupedCourseHubs,
  getCourseGuidePagesByCourseSlug,
  getPublicCourseSectionBundle,
  getCourseGuidePageById,
  toggleCourseApproval,
  deleteCourseGuidePage,
} from '../controllers/courseGuide.controller.js';
import { protect, restrictTo, optionalAuth } from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';

const router = express.Router();

// Dynamic global year settings
router.get('/settings/year', getGlobalCourseYear);
router.put('/settings/year', protect, restrictTo('admin', 'superadmin'), updateGlobalCourseYear);

// Grouped Course Hubs list (authenticated gets all + counts; public only gets approved published)
router.get('/groups', optionalAuth, getGroupedCourseHubs);

// Course sections by courseSlug & combined public section bundle
router.get('/by-course/:courseSlug', optionalAuth, getCourseGuidePagesByCourseSlug);
router.get('/public/:courseSlug/:sectionSlug', optionalAuth, getPublicCourseSectionBundle);

// Create section
router.post(
  '/',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  upload.fields([{ name: 'featuredImage', maxCount: 1 }]),
  createCourseGuidePage
);

// Superadmin approval toggle across course group
router.put('/:id/toggle-approval', protect, restrictTo('admin', 'superadmin'), toggleCourseApproval);

// Single section CRUD by ID
router
  .route('/:id')
  .get(protect, getCourseGuidePageById)
  .put(
    protect,
    restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
    upload.fields([{ name: 'featuredImage', maxCount: 1 }]),
    updateCourseGuidePage
  )
  .delete(protect, restrictTo('admin', 'superadmin'), deleteCourseGuidePage);

export default router;

