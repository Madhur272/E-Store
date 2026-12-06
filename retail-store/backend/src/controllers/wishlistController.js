import Product from '../models/product.js';
import RestockSub from '../models/restockSub.js';

// POST /api/wishlist/subscribe (Customer)
export const subscribeToRestock = async (req, res, next) => {
  try {
    const { productId, customerEmail, customerName } = req.body;

    if (!productId || !customerEmail) {
      return res.status(400).json({ message: 'productId and customerEmail are required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.inStock && product.stockQuantity > 0) {
      return res.status(400).json({ message: 'Product is currently in stock' });
    }

    const existing = await RestockSub.findOne({
      productId,
      customerEmail: customerEmail.toLowerCase().trim(),
      notified: false,
    });

    if (existing) {
      return res.status(200).json({
        message: 'You are already on the waitlist for this product',
        subscription: existing,
      });
    }

    const subscription = await RestockSub.create({
      productId,
      customerEmail,
      customerName: customerName || 'Customer',
    });

    res.status(201).json({
      message: 'Added to wishlist! We will email you once it is back in stock.',
      subscription,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/wishlist/demand (Admin - Shows waitlist counts per out-of-stock product)
export const getRestockDemand = async (req, res, next) => {
  try {
    const demand = await RestockSub.aggregate([
      { $match: { notified: false } },
      { $group: { _id: '$productId', waitingCount: { $sum: 1 } } },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      { $sort: { waitingCount: -1 } },
    ]);

    res.json(demand);
  } catch (error) {
    next(error);
  }
};