import express from 'express';
import {
  getCustomerWishlist,
  removeCustomerWishlistItem,
  subscribeToRestock,
  getRestockDemand,
} from '../controllers/wishlistController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { protectCustomer } from '../middleware/customerAuthMiddleware.js';

const router = express.Router();

router.post('/subscribe', protectCustomer, subscribeToRestock);
router.get('/mine', protectCustomer, getCustomerWishlist);
router.delete('/mine/:productId', protectCustomer, removeCustomerWishlistItem);
router.get('/demand', protectAdmin, getRestockDemand);

export default router;