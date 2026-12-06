import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProductStock,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Public storefront endpoints
router.get('/', getProducts);
router.get('/:id', getProductById);

// Protected seller/admin endpoints
router.post('/', protectAdmin, uploadSingleImage, createProduct);
router.patch('/:id/stock', protectAdmin, updateProductStock);
router.put('/:id', protectAdmin, uploadSingleImage, updateProduct);
router.delete('/:id', protectAdmin, deleteProduct);

export default router;