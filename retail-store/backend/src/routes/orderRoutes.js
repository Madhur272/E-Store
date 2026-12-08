import express from 'express';
import {
  getAllOrders,
  resendOrderTelegramNotification,
} from '../controllers/orderController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protectAdmin, getAllOrders);
router.post('/:orderId/telegram-notification', protectAdmin, resendOrderTelegramNotification);

export default router;
