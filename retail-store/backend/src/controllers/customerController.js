import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Customer from '../models/customer.js';
import Product from '../models/product.js';
import RestockSub from '../models/restockSub.js';
import { sendCustomerOtp } from '../services/emailServices.js';
import {
  deleteImageFromCloudinary,
  uploadImageToCloudinary,
} from '../services/imageServices.js';

const OTP_LIFETIME_MS = 10 * 60 * 1000;
const OTP_REQUEST_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const hashOtp = (email, otp) =>
  createHmac('sha256', process.env.JWT_SECRET)
    .update(`${email}:${otp}`)
    .digest('hex');

const isValidOtp = (email, otp, storedHash) => {
  const submittedHash = Buffer.from(hashOtp(email, otp), 'hex');
  const expectedHash = Buffer.from(storedHash || '', 'hex');
  return (
    submittedHash.length === expectedHash.length &&
    expectedHash.length > 0 &&
    timingSafeEqual(submittedHash, expectedHash)
  );
};

const clearOtp = (customer) => {
  customer.otpHash = undefined;
  customer.otpExpiresAt = undefined;
  customer.otpPurpose = undefined;
  customer.otpAttempts = 0;
};

const makeCustomerToken = (customerId) =>
  jwt.sign({ id: customerId, type: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });

const serializeProfile = (customer) => ({
  _id: customer._id,
  email: customer.email,
  emailVerified: customer.emailVerified,
  name: customer.name,
  mobile: customer.mobile,
  address: customer.address || {},
  avatarUrl: customer.avatarUrl || '',
  hasPassword: Boolean(customer.password),
});

const serializeCart = (customer) =>
  customer.cart
    .filter((entry) => entry.product)
    .map((entry) => ({
      product: entry.product,
      quantity: entry.quantity,
    }));

export const requestCustomerOtp = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const name = String(req.body.name || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'A valid email address is required' });
    }

    let customer = await Customer.findOne({ email }).select(
      '+otpHash +otpExpiresAt +otpRequestedAt +otpAttempts'
    );
    const now = Date.now();

    if (
      customer?.otpRequestedAt &&
      now - customer.otpRequestedAt.getTime() < OTP_REQUEST_COOLDOWN_MS
    ) {
      return res.status(429).json({ message: 'Please wait before requesting another code' });
    }

    if (!customer) {
      customer = new Customer({
        email,
        name: name || email.split('@')[0],
      });
    } else if (!customer.emailVerified && name) {
      customer.name = name;
    }

    const otp = String(randomInt(0, 1000000)).padStart(6, '0');
    customer.otpHash = hashOtp(email, otp);
    customer.otpExpiresAt = new Date(now + OTP_LIFETIME_MS);
    customer.otpRequestedAt = new Date(now);
    customer.otpAttempts = 0;
    customer.otpPurpose = 'sign-in';
    await customer.save();

    try {
      await sendCustomerOtp(email, otp, 'sign-in');
    } catch (error) {
      clearOtp(customer);
      await customer.save();
      throw error;
    }

    res.json({ message: 'If the address can receive email, a verification code has been sent.' });
  } catch (error) {
    next(error);
  }
};

export const verifyCustomerOtp = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'A valid email and 6-digit code are required' });
    }

    const customer = await Customer.findOne({ email }).select(
      '+otpHash +otpExpiresAt +otpAttempts +otpPurpose +password'
    );
    if (
      !customer ||
      !customer.otpHash ||
      !customer.otpExpiresAt ||
      (customer.otpPurpose && customer.otpPurpose !== 'sign-in') ||
      customer.otpExpiresAt.getTime() <= Date.now()
    ) {
      return res.status(401).json({ message: 'The code is invalid or expired' });
    }

    if (customer.otpAttempts >= MAX_OTP_ATTEMPTS) {
      clearOtp(customer);
      await customer.save();
      return res.status(429).json({ message: 'Too many attempts. Request a new code.' });
    }

    if (!isValidOtp(email, otp, customer.otpHash)) {
      customer.otpAttempts += 1;
      if (customer.otpAttempts >= MAX_OTP_ATTEMPTS) {
        clearOtp(customer);
      }
      await customer.save();
      return res.status(401).json({ message: 'The code is invalid or expired' });
    }

    customer.emailVerified = true;
    clearOtp(customer);
    await customer.save();

    res.json({
      token: makeCustomerToken(customer._id),
      profile: serializeProfile(customer),
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerProfile = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.customer._id)
      .select('email name mobile address avatarUrl emailVerified password cart')
      .populate('cart.product');
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const subscriptions = await RestockSub.find({
      customerEmail: customer.email,
      notified: false,
    }).select('productId');

    res.json({
      profile: serializeProfile(customer),
      cart: serializeCart(customer),
      wishlistProductIds: subscriptions.map(({ productId }) => productId.toString()),
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomerProfile = async (req, res, next) => {
  let uploadedAvatar;
  let profileSaved = false;

  try {
    const name = String(req.body.name || '').trim();
    const mobile = String(req.body.mobile || '').trim();
    const mobileDigits = mobile.replace(/\D/g, '');
    let address;
    try {
      address = JSON.parse(req.body.address || '{}');
    } catch {
      return res.status(400).json({ message: 'Address must be valid JSON.' });
    }

    if (!name) {
      return res.status(400).json({ message: 'Name is required.' });
    }
    if (
      !/^[+0-9\s()-]+$/.test(mobile) ||
      mobileDigits.length < 7 ||
      mobileDigits.length > 15
    ) {
      return res.status(400).json({ message: 'Enter a valid mobile number.' });
    }
    if (!address || typeof address !== 'object' || Array.isArray(address)) {
      return res.status(400).json({ message: 'Address must be an object.' });
    }

    const customer = await Customer.findById(req.customer._id)
      .select('email name mobile address avatarUrl avatarPublicId emailVerified password');
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const previousAvatarPublicId = customer.avatarPublicId;
    if (req.file) {
      uploadedAvatar = await uploadImageToCloudinary(
        req.file.buffer,
        'customer_avatars'
      );
      customer.avatarUrl = uploadedAvatar.imageUrl;
      customer.avatarPublicId = uploadedAvatar.publicId;
    } else if (req.body.removeAvatar === 'true') {
      customer.avatarUrl = '';
      customer.avatarPublicId = '';
    }

    customer.name = name;
    customer.mobile = mobile;
    customer.address = {
      addressLine1: String(address.addressLine1 || '').trim(),
      addressLine2: String(address.addressLine2 || '').trim(),
      city: String(address.city || '').trim(),
      state: String(address.state || '').trim(),
      postalCode: String(address.postalCode || '').trim(),
      country: String(address.country || '').trim(),
    };

    await customer.save();
    profileSaved = true;

    if (
      previousAvatarPublicId &&
      previousAvatarPublicId !== customer.avatarPublicId
    ) {
      await deleteImageFromCloudinary(previousAvatarPublicId);
    }

    res.json({ profile: serializeProfile(customer) });
  } catch (error) {
    if (!profileSaved && uploadedAvatar?.publicId) {
      await deleteImageFromCloudinary(uploadedAvatar.publicId);
    }
    next(error);
  }
};

export const passwordLogin = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const customer = await Customer.findOne({ email }).select('+password');
    if (
      !customer ||
      !customer.emailVerified ||
      !customer.password ||
      !(await bcrypt.compare(password, customer.password))
    ) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    res.json({ token: makeCustomerToken(customer._id) });
  } catch (error) {
    next(error);
  }
};

export const requestPasswordResetOtp = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }

    const customer = await Customer.findOne({ email }).select(
      '+otpHash +otpExpiresAt +otpRequestedAt +otpAttempts +otpPurpose'
    );
    const genericMessage =
      'If a verified account exists for this address, a password reset code has been sent.';
    if (!customer?.emailVerified) {
      return res.json({ message: genericMessage });
    }

    const now = Date.now();
    if (
      customer.otpPurpose === 'password-reset' &&
      customer.otpRequestedAt &&
      now - customer.otpRequestedAt.getTime() < OTP_REQUEST_COOLDOWN_MS
    ) {
      return res.json({ message: genericMessage });
    }

    const otp = String(randomInt(0, 1000000)).padStart(6, '0');
    customer.otpHash = hashOtp(email, otp);
    customer.otpExpiresAt = new Date(now + OTP_LIFETIME_MS);
    customer.otpRequestedAt = new Date(now);
    customer.otpAttempts = 0;
    customer.otpPurpose = 'password-reset';
    await customer.save();

    try {
      await sendCustomerOtp(email, otp, 'password-reset');
    } catch (error) {
      clearOtp(customer);
      await customer.save();
      throw error;
    }

    res.json({ message: genericMessage });
  } catch (error) {
    next(error);
  }
};

export const resetCustomerPassword = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();
    const password = String(req.body.password || '');
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\d{6}$/.test(otp) ||
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        message: 'Enter a valid code and a password between 8 and 72 bytes.',
      });
    }

    const customer = await Customer.findOne({ email }).select(
      '+otpHash +otpExpiresAt +otpAttempts +otpPurpose +password'
    );
    if (
      !customer ||
      !customer.emailVerified ||
      !customer.otpHash ||
      customer.otpPurpose !== 'password-reset' ||
      !customer.otpExpiresAt ||
      customer.otpExpiresAt.getTime() <= Date.now()
    ) {
      return res.status(401).json({ message: 'The code is invalid or expired.' });
    }

    if (customer.otpAttempts >= MAX_OTP_ATTEMPTS) {
      clearOtp(customer);
      await customer.save();
      return res.status(429).json({ message: 'Too many attempts. Request a new code.' });
    }
    if (!isValidOtp(email, otp, customer.otpHash)) {
      customer.otpAttempts += 1;
      if (customer.otpAttempts >= MAX_OTP_ATTEMPTS) clearOtp(customer);
      await customer.save();
      return res.status(401).json({ message: 'The code is invalid or expired.' });
    }

    customer.password = password;
    clearOtp(customer);
    await customer.save();
    res.json({ message: 'Password updated. You can now sign in with it.' });
  } catch (error) {
    next(error);
  }
};

export const updateCustomerCart = async (req, res, next) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: 'Quantity must be a non-negative integer' });
    }

    const customer = await Customer.findById(req.customer._id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const productId = req.params.productId;
    const existingIndex = customer.cart.findIndex(
      (entry) => entry.product.toString() === productId
    );

    if (quantity === 0) {
      if (existingIndex !== -1) customer.cart.splice(existingIndex, 1);
    } else {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      if (!product.inStock || product.stockQuantity < quantity) {
        return res.status(409).json({ message: 'Requested quantity exceeds available stock' });
      }

      if (existingIndex === -1) {
        customer.cart.push({ product: product._id, quantity });
      } else {
        customer.cart[existingIndex].quantity = quantity;
      }
    }

    await customer.save();
    await customer.populate('cart.product');
    res.json({ cart: serializeCart(customer) });
  } catch (error) {
    next(error);
  }
};
