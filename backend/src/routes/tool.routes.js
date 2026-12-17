import express from 'express';
import {
  getToolsHub,
  resolvePublicToolRoute,
  getAdminToolCategories,
  createToolCategory,
  updateToolCategory,
  toggleToolCategory,
  deleteToolCategory,
  getAdminToolSubCategories,
  createToolSubCategory,
  updateToolSubCategory,
  toggleToolSubCategory,
  deleteToolSubCategory,
  getAdminTools,
  getAdminToolById,
  createTool,
  updateTool,
  toggleToolStatus,
  deleteTool,
  seedDefaultTools,
} from '../controllers/tool.controller.js';
import { protect, restrictTo } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public routes
router.get('/hub', getToolsHub);
router.get('/resolve', resolvePublicToolRoute);

// Admin seed starter tools
router.post('/admin/seed-defaults', protect, restrictTo('admin', 'superadmin'), seedDefaultTools);

// Admin Categories
router.get('/admin/categories', protect, getAdminToolCategories);
router.post(
  '/admin/categories',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  createToolCategory
);
router.put(
  '/admin/categories/:id',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  updateToolCategory
);
router.patch(
  '/admin/categories/:id/toggle',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  toggleToolCategory
);
router.delete('/admin/categories/:id', protect, restrictTo('admin', 'superadmin'), deleteToolCategory);

// Admin Sub-Categories
router.get('/admin/subcategories', protect, getAdminToolSubCategories);
router.post(
  '/admin/subcategories',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  createToolSubCategory
);
router.put(
  '/admin/subcategories/:id',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  updateToolSubCategory
);
router.patch(
  '/admin/subcategories/:id/toggle',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  toggleToolSubCategory
);
router.delete('/admin/subcategories/:id', protect, restrictTo('admin', 'superadmin'), deleteToolSubCategory);

// Admin Tools CRUD
router.get('/admin/items', protect, getAdminTools);
router.get('/admin/items/:id', protect, getAdminToolById);
router.post(
  '/admin/items',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  createTool
);
router.put(
  '/admin/items/:id',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  updateTool
);
router.patch(
  '/admin/items/:id/toggle',
  protect,
  restrictTo('admin', 'superadmin', 'editor', 'author', 'writer'),
  toggleToolStatus
);
router.delete('/admin/items/:id', protect, restrictTo('admin', 'superadmin'), deleteTool);

export default router;

