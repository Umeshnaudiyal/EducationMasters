import express from 'express';
import {
  createLead,
  getLeads,
  getLeadStats,
  getLeadById,
  updateLead,
  addFollowUp,
  deleteLead,
} from '../controllers/lead.controller.js';
import { optionalAuth, protect } from '../middlewares/auth.middleware.js';

const router = express.Router({ mergeParams: true });

// Lead statistics & timeline for CRM graph
router.get('/stats', optionalAuth, getLeadStats);

// Main collection routes: POST to capture lead, GET to list leads
router
  .route('/')
  .post(optionalAuth, createLead)
  .get(optionalAuth, getLeads);

// Single lead routes
router
  .route('/:id')
  .get(optionalAuth, getLeadById)
  .put(optionalAuth, updateLead)
  .patch(optionalAuth, updateLead)
  .delete(optionalAuth, deleteLead);

// Follow-up logging route
router.post('/:id/followup', optionalAuth, addFollowUp);

export default router;

