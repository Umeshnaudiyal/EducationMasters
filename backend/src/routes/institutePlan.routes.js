import express from 'express';
import {
  getPlans,
  getAllPlansAdmin,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  addFlashDeal,
  toggleFlashDeal,
  deleteFlashDeal,
  getPlanFeatures,
  createPlanFeature,
  updatePlanFeature,
  deletePlanFeature,
} from '../controllers/institutePlan.controller.js';
import { verifyJWT, optionalAuth } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Dynamic comparison features catalog (must precede /:id)
router.get('/features', getPlanFeatures);
router.post('/features', optionalAuth, createPlanFeature);
router.put('/features/:featureId', optionalAuth, updatePlanFeature);
router.delete('/features/:featureId', optionalAuth, deletePlanFeature);

// Public routes
router.get('/', getPlans);

// Admin routes
router.get('/admin/all', getAllPlansAdmin);
router.get('/:id', getPlanById);
router.post('/', optionalAuth, createPlan);
router.put('/:id', optionalAuth, updatePlan);
router.delete('/:id', optionalAuth, deletePlan);

// Flash Deals sub-routes
router.post('/:id/flash-deals', optionalAuth, addFlashDeal);
router.patch('/:id/flash-deals/:dealId', optionalAuth, toggleFlashDeal);
router.delete('/:id/flash-deals/:dealId', optionalAuth, deleteFlashDeal);

export default router;

