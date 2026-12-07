import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    addressLine1: { type: String, trim: true, default: '' },
    addressLine2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const customerSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      immutable: true,
    },
    name: { type: String, trim: true, default: '' },
    mobile: { type: String, trim: true, default: '' },
    address: { type: addressSchema, default: () => ({}) },
    avatarUrl: { type: String, default: '' },
    avatarPublicId: { type: String, default: '' },
    password: { type: String, select: false },
    emailVerified: { type: Boolean, default: false },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpRequestedAt: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpPurpose: { type: String, select: false },
    cart: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

customerSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

export default mongoose.models.Customer || mongoose.model('Customer', customerSchema);
