import express from 'express';
import {
  getPublicAdverts,
  getAllSlotsAndAdverts,
  getAdvertBySlotKey,
  saveAdvert,
  toggleAdvert,
  resetAdvertToDefault,
  trackClick,
  trackImpression,
} from '../controllers/advert.controller.js';
import { protect, restrictTo } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Public Routes (Frontend website consumption)
router.get('/public', getPublicAdverts);
router.post('/click/:slotKey', trackClick);
router.post('/impression/:slotKey', trackImpression);

// Protected Admin Routes (Ad Management System)
router.use(protect);
router.use(restrictTo('admin', 'superadmin', 'manager'));

router.get('/slots', getAllSlotsAndAdverts);
router.get('/slot/:slotKey', getAdvertBySlotKey);
router.post('/save', saveAdvert);
router.patch('/:slotKey/toggle', toggleAdvert);
router.delete('/:slotKey/reset', resetAdvertToDefault);

export default router;
