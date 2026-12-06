import express from 'express';
import { loginAdmin, setupInitialAdmin } from '../controllers/authController.js';

const router = express.Router();

router.post('/login', loginAdmin);
router.post('/setup', setupInitialAdmin);

export default router;