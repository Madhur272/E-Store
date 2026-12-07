import express from 'express';
import {
  getCustomerProfile,
  passwordLogin,
  requestPasswordResetOtp,
  requestCustomerOtp,
  resetCustomerPassword,
  updateCustomerProfile,
  updateCustomerCart,
  verifyCustomerOtp,
} from '../controllers/customerController.js';
import {
  createCustomerOrder,
  getCustomerOrders,
} from '../controllers/orderController.js';
import { protectCustomer } from '../middleware/customerAuthMiddleware.js';
import { uploadCustomerAvatar } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/auth/request-otp', requestCustomerOtp);
router.post('/auth/verify-otp', verifyCustomerOtp);
router.post('/auth/password-login', passwordLogin);
router.post('/auth/request-password-reset', requestPasswordResetOtp);
router.post('/auth/reset-password', resetCustomerPassword);
router.get('/me', protectCustomer, getCustomerProfile);
router.patch('/me', protectCustomer, uploadCustomerAvatar, updateCustomerProfile);
router.put('/me/cart/:productId', protectCustomer, updateCustomerCart);
router.get('/me/orders', protectCustomer, getCustomerOrders);
router.post('/me/orders', protectCustomer, createCustomerOrder);

export default router;
