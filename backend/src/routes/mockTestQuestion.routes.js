import express from 'express';
import {
  getAllMockTestQuestions,
  getMockTestQuestions,
  createMockTestQuestion,
  updateMockTestQuestion,
  deleteMockTestQuestion,
  importExcelToMockTest,
  importBulkStructuredQuestions,
  updateMockTestSections,
} from '../controllers/mockTestQuestion.controller.js';
import { verifyJWT, optionalAuth } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Admin global questions listing route
router.get('/', optionalAuth, getAllMockTestQuestions);

// Public / Candidate routes (to fetch questions for test attempt)
router.get('/test/:testId', optionalAuth, getMockTestQuestions);

// Admin routes
router.post('/test/:testId', optionalAuth, createMockTestQuestion);
router.post('/test/:testId/import-excel', optionalAuth, importExcelToMockTest);
router.post('/test/:testId/import-bulk', optionalAuth, importBulkStructuredQuestions);
router.put('/test/:testId/sections', optionalAuth, updateMockTestSections);
router.put('/:questionId', optionalAuth, updateMockTestQuestion);
router.delete('/:questionId', optionalAuth, deleteMockTestQuestion);

export default router;

