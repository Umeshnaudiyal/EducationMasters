import express from 'express';
import { checkPopupStatus, recordPopupUnlock } from '../controllers/popupTracker.controller.js';

const router = express.Router();

router.get('/status', checkPopupStatus);
router.post('/unlock', recordPopupUnlock);

export default router;

