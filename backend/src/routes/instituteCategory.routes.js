import express from 'express';
import {
  getInstituteCategories,
  getAllInstituteCategories,
  getInstituteCategoryById,
  createInstituteCategory,
  updateInstituteCategory,
  deleteInstituteCategory,
  bulkActionInstituteCategories,
} from '../controllers/instituteCategory.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/all', optionalAuth, getAllInstituteCategories);
router.post('/bulk', bulkActionInstituteCategories);
router.route('/').get(optionalAuth, getInstituteCategories).post(createInstituteCategory);
router.route('/:id').get(getInstituteCategoryById).put(updateInstituteCategory).delete(deleteInstituteCategory);

export default router;

