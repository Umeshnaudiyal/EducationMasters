import express from 'express';
import {
  getTopics,
  getTopicById,
  getTopicStudyView,
  createTopic,
  updateTopic,
  deleteTopic,
  bulkActionTopics,
} from '../controllers/topic.controller.js';
import {
  getPublicTopicPlans,
  getAdminTopicPlans,
  createTopicPlan,
  updateTopicPlan,
  deleteTopicPlan,
  checkTopicAccess,
  createTopicPlanOrder,
  verifyTopicPlanPayment,
} from '../controllers/topicPlan.controller.js';
import { protect, optionalAuth, restrictTo } from '../middlewares/auth.middleware.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

const router = express.Router();

const TOPIC_CACHE_PATTERNS = ['topic*', 'class*', 'search*'];

// Topic Plans & Payment Unlock Routes (must come before /:id)
router.get('/plans', getPublicTopicPlans);
router.get('/plans/check-access', optionalAuth, checkTopicAccess);
router.post('/plans/create-order', protect, createTopicPlanOrder);
router.post('/plans/verify-payment', protect, verifyTopicPlanPayment);

router.get('/plans/admin', protect, restrictTo('admin', 'superadmin'), getAdminTopicPlans);
router.post('/plans/admin', protect, restrictTo('admin', 'superadmin'), invalidateCache(...TOPIC_CACHE_PATTERNS), createTopicPlan);
router.put('/plans/admin/:id', protect, restrictTo('admin', 'superadmin'), invalidateCache(...TOPIC_CACHE_PATTERNS), updateTopicPlan);
router.delete('/plans/admin/:id', protect, restrictTo('admin', 'superadmin'), invalidateCache(...TOPIC_CACHE_PATTERNS), deleteTopicPlan);

router.get('/study-view', getTopicStudyView);
router.post('/bulk', invalidateCache(...TOPIC_CACHE_PATTERNS), bulkActionTopics);
router.route('/')
  .get(getTopics)
  .post(invalidateCache(...TOPIC_CACHE_PATTERNS), createTopic);
router.route('/:id')
  .get(getTopicById)
  .put(invalidateCache(...TOPIC_CACHE_PATTERNS), updateTopic)
  .delete(invalidateCache(...TOPIC_CACHE_PATTERNS), deleteTopic);

export default router;
