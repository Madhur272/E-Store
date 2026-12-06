import express from 'express';
import {
  subscribeToRestock,
  getRestockDemand,
} from '../controllers/wishlistController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/subscribe', subscribeToRestock);
router.get('/demand', protectAdmin, getRestockDemand);

export default router;