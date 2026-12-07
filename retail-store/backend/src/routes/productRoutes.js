import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProductStock,
  updateProduct,
  patchProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { uploadProductImages } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Public storefront endpoints
router.get('/', getProducts);
router.get('/:id', getProductById);

// Protected seller/admin endpoints
router.post('/', protectAdmin, uploadProductImages, createProduct);
router.patch('/:id/stock', protectAdmin, updateProductStock);
router.patch('/:id', protectAdmin, uploadProductImages, patchProduct);
router.put('/:id', protectAdmin, uploadProductImages, updateProduct);
router.delete('/:id', protectAdmin, deleteProduct);

export default router;