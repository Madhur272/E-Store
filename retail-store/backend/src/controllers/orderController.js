import Customer from '../models/customer.js';
import Order from '../models/order.js';
import Product from '../models/product.js';
import { sendOrderTelegramNotification } from '../services/telegramServices.js';

export const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate({ path: 'customer', select: 'name email mobile' })
      .lean();
    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

export const resendOrderTelegramNotification = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId).populate('customer', 'email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (!order.customerEmail) {
      order.customerEmail = order.customer?.email || 'Unavailable';
    }

    let notificationError;
    try {
      await sendOrderTelegramNotification(order);
    } catch (error) {
      notificationError = error;
    }

    order.telegramNotificationStatus = notificationError ? 'failed' : 'sent';
    order.telegramNotifiedAt = notificationError ? null : new Date();
    await order.save();

    if (notificationError) {
      return res.status(502).json({
        message: 'The order is saved, but its Telegram notification could not be sent.',
      });
    }
    return res.json({ order });
  } catch (error) {
    next(error);
  }
};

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
      customerEmail: customer.email,
      items,
      deliveryAddress,
      subtotal,
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'pending',
      status: 'placed',
    });

    customer.cart = [];
    await customer.save();

    let sellerNotificationSent = false;
    try {
      await sendOrderTelegramNotification(createdOrder);
      sellerNotificationSent = true;
      createdOrder.telegramNotificationStatus = 'sent';
      createdOrder.telegramNotifiedAt = new Date();
    } catch (notificationError) {
      createdOrder.telegramNotificationStatus = 'failed';
      console.error(
        `Telegram notification failed for order ${createdOrder._id}:`,
        notificationError.message
      );
    }

    try {
      await createdOrder.save();
    } catch (notificationStatusError) {
      console.error(
        `Could not save Telegram notification status for order ${createdOrder._id}:`,
        notificationStatusError
      );
    }

    res.status(201).json({ order: createdOrder, sellerNotificationSent });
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
