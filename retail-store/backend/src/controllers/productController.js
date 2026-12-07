import Product from '../models/product.js';
import RestockSub from '../models/restockSub.js';
import {
  uploadImagesToCloudinary,
  deleteImageFromCloudinary,
} from '../services/imageServices.js';
import { notifyRestockSubscribers } from '../services/stockAlertServices.js';

const getUploadedImages = (req) => [
  ...(req.files?.images || []),
  ...(req.files?.image || []),
];

const getProductImagePublicIds = (product) => [
  ...new Set([
    ...(product.images || []).map((image) => image.cloudinaryPublicId),
    product.cloudinaryPublicId,
  ].filter(Boolean)),
];

// GET /api/products (Public catalog + optional filters for admin/storefront)
export const getProducts = async (req, res, next) => {
  try {
    const { search, category, inStock } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (inStock === 'true') {
      filter.inStock = true;
    } else if (inStock === 'false') {
      filter.inStock = false;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter).sort({ updatedAt: -1 });
    res.json(products);
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    next(error);
  }
};

// POST /api/products (Admin - Product image upload + registration)
export const createProduct = async (req, res, next) => {
  let uploadedImages = [];

  try {
    const files = getUploadedImages(req);
    if (files.length === 0) {
      return res.status(400).json({ message: 'At least one product image is required' });
    }

    const { name, sku, description, price, stockQuantity, category } = req.body;
    uploadedImages = await uploadImagesToCloudinary(files);
    const primaryImage = uploadedImages[0];

    const product = await Product.create({
      name,
      sku,
      description,
      price: Number(price),
      stockQuantity: Number(stockQuantity ?? 0),
      category: category || 'General',
      imageUrl: primaryImage.imageUrl,
      cloudinaryPublicId: primaryImage.publicId,
      images: uploadedImages.map(({ imageUrl, publicId }) => ({
        imageUrl,
        cloudinaryPublicId: publicId,
      })),
    });

    uploadedImages = [];
    res.status(201).json(product);
  } catch (error) {
    await Promise.all(
      uploadedImages.map(({ publicId }) => deleteImageFromCloudinary(publicId))
    );
    next(error);
  }
};

// PATCH /api/products/:id/stock (Admin - Fast phone stock adjustment + restock trigger)
export const updateProductStock = async (req, res, next) => {
  try {
    const { stockQuantity } = req.body;
    const parsedStock = Number(stockQuantity);

    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: 'Valid non-negative stockQuantity is required' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const wasOutOfStock = product.stockQuantity === 0;
    product.stockQuantity = parsedStock;
    await product.save(); // pre-save hook updates product.inStock automatically

    // Fire restock emails asynchronously if item transitioned from 0 -> >0
    if (wasOutOfStock && parsedStock > 0) {
      notifyRestockSubscribers(product).catch((err) =>
        console.error('Background restock alert error:', err)
      );
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
};

// PUT /api/products/:id (Admin - Full product edit, optional image replacement)
export const updateProduct = async (req, res, next) => {
  let uploadedImages = [];

  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const wasOutOfStock = product.stockQuantity === 0;
    const { name, sku, description, price, stockQuantity, category } = req.body;
    const files = getUploadedImages(req);
    let previousImagePublicIds = [];

    if (files.length > 0) {
      uploadedImages = await uploadImagesToCloudinary(files);
      previousImagePublicIds = getProductImagePublicIds(product);
      const primaryImage = uploadedImages[0];
      product.imageUrl = primaryImage.imageUrl;
      product.cloudinaryPublicId = primaryImage.publicId;
      product.images = uploadedImages.map(({ imageUrl, publicId }) => ({
        imageUrl,
        cloudinaryPublicId: publicId,
      }));
    }

    if (name !== undefined) product.name = name;
    if (sku !== undefined) product.sku = sku;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);
    if (category !== undefined) product.category = category;
    if (stockQuantity !== undefined) product.stockQuantity = Number(stockQuantity);

    await product.save();
    uploadedImages = [];

    await Promise.all(
      previousImagePublicIds.map((publicId) => deleteImageFromCloudinary(publicId))
    );

    if (wasOutOfStock && product.stockQuantity > 0) {
      notifyRestockSubscribers(product).catch((err) =>
        console.error('Background restock alert error:', err)
      );
    }

    res.json(product);
  } catch (error) {
    await Promise.all(
      uploadedImages.map(({ publicId }) => deleteImageFromCloudinary(publicId))
    );
    next(error);
  }
};

// DELETE /api/products/:id (Admin)
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await Promise.all(
      getProductImagePublicIds(product).map((publicId) =>
        deleteImageFromCloudinary(publicId)
      )
    );
    await RestockSub.deleteMany({ productId: product._id });
    await product.deleteOne();

    res.json({ message: 'Product deleted' });
  } catch (error) {
    next(error);
  }
};