import mongoose from 'mongoose';

const restockSubSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    customerName: { type: String, trim: true, default: 'Customer' },
    notified: { type: Boolean, default: false, index: true },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

// Prevent duplicate subscriptions for the same product + email while unnotified
restockSubSchema.index(
  { productId: 1, customerEmail: 1, notified: 1 },
  { unique: true, partialFilterExpression: { notified: false } }
);

export default mongoose.model('RestockSub', restockSubSchema);