import Customer from '../models/customer.js';
import Order from '../models/order.js';
import Product from '../models/product.js';

const normalizeDeliveryAddress = (address = {}) => ({
  name: String(address.name || '').trim(),
  mobile: String(address.mobile || '').trim(),
  addressLine1: String(address.addressLine1 || '').trim(),
  addressLine2: String(address.addressLine2 || '').trim(),
  city: String(address.city || '').trim(),
  state: String(address.state || '').trim(),
  postalCode: String(address.postalCode || '').trim(),
  country: String(address.country || '').trim(),
});

const restoreReservedStock = async (reservations) => {
  for (const { productId, quantity } of reservations) {
    await Product.updateOne(
      { _id: productId },
      [
        {
          $set: {
            stockQuantity: { $add: ['$stockQuantity', quantity] },
            inStock: { $gt: [{ $add: ['$stockQuantity', quantity] }, 0] },
          },
        },
      ],
      { updatePipeline: true }
    );
  }
};

export const getCustomerOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.customer._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

export const createCustomerOrder = async (req, res, next) => {
  const reservations = [];
  let createdOrder;

  try {
    if (
      !req.body.deliveryAddress ||
      typeof req.body.deliveryAddress !== 'object' ||
      Array.isArray(req.body.deliveryAddress)
    ) {
      return res.status(400).json({ message: 'A delivery address is required.' });
    }
    const deliveryAddress = normalizeDeliveryAddress(req.body.deliveryAddress);
    const mobileDigits = deliveryAddress.mobile.replace(/\D/g, '');
    if (
      !deliveryAddress.name ||
      mobileDigits.length < 7 ||
      mobileDigits.length > 15 ||
      !deliveryAddress.addressLine1 ||
      !deliveryAddress.city ||
      !deliveryAddress.state ||
      !deliveryAddress.postalCode ||
      !deliveryAddress.country
    ) {
      return res.status(400).json({
        message: 'A complete delivery name, mobile number, and address are required.',
      });
    }

    const customer = await Customer.findById(req.customer._id).populate('cart.product');
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    if (!customer.cart.length) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    const items = [];
    for (const entry of customer.cart) {
      const product = entry.product;
      if (!product) {
        const error = new Error('A product in your cart is no longer available.');
        error.statusCode = 409;
        throw error;
      }

      const quantity = entry.quantity;
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          inStock: true,
          stockQuantity: { $gte: quantity },
        },
        [
          {
            $set: {
              stockQuantity: { $subtract: ['$stockQuantity', quantity] },
              inStock: { $gt: [{ $subtract: ['$stockQuantity', quantity] }, 0] },
            },
          },
        ],
        { new: true, updatePipeline: true }
      );

      if (!updatedProduct) {
        const error = new Error(`${product.name} no longer has enough stock.`);
        error.statusCode = 409;
        throw error;
      }

      reservations.push({ productId: product._id, quantity });
      items.push({
        productId: product._id,
        name: product.name,
        sku: product.sku,
        imageUrl: product.images?.[0]?.imageUrl || product.imageUrl,
        unitPrice: product.price,
        quantity,
      });
    }

    const subtotal = items.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0
    );
    createdOrder = await Order.create({
      customer: customer._id,
      items,
      deliveryAddress,
      subtotal,
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'pending',
      status: 'placed',
    });

    customer.cart = [];
    await customer.save();
    res.status(201).json({ order: createdOrder });
  } catch (error) {
    try {
      if (createdOrder) {
        await Order.deleteOne({ _id: createdOrder._id, customer: req.customer._id });
      }
      if (reservations.length) await restoreReservedStock(reservations);
    } catch (rollbackError) {
      console.error('Failed to roll back an incomplete customer order:', rollbackError);
      error.statusCode = 500;
      error.message = 'The order could not be completed safely. Please contact support.';
    }
    next(error);
  }
};
