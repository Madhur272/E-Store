import express from 'express';
import {
  getAdminProfile,
  loginAdmin,
  setupInitialAdmin,
  updateAdminProfilePicture,
} from '../controllers/authController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { uploadAdminAvatar } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/login', loginAdmin);
router.post('/setup', setupInitialAdmin);
router.get('/me', protectAdmin, getAdminProfile);
router.patch('/me', protectAdmin, uploadAdminAvatar, updateAdminProfilePicture);

export default router;