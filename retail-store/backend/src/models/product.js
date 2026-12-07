import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    stockQuantity: { type: Number, required: true, min: 0, default: 0 },
    inStock: { type: Boolean, default: false },
    category: { type: String, default: 'General', index: true },
    imageUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },
    images: {
      type: [productImageSchema],
      default: [],
      validate: {
        validator: (images) => images.length <= 5,
        message: 'A product can have at most 5 images',
      },
    },
  },
  { timestamps: true }
);

// Keep inStock boolean automatically synced with stockQuantity (no `next` param in Mongoose 9+)
productSchema.pre('save', function () {
  this.inStock = this.stockQuantity > 0;
});

export default mongoose.models.Product || mongoose.model('Product', productSchema);