import jwt from 'jsonwebtoken';
import Admin from '../models/admin.js';
import {
  deleteImageFromCloudinary,
  uploadImageToCloudinary,
} from '../services/imageServices.js';

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// POST /api/auth/login
export const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin || !(await admin.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id: admin._id,
      email: admin.email,
      token: generateToken(admin._id),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/setup (One-time seller account creation)
export const setupInitialAdmin = async (req, res, next) => {
  try {
    const existingCount = await Admin.countDocuments();
    if (existingCount > 0) {
      return res.status(403).json({ message: 'Admin account already initialized' });
    }

    const { email, password } = req.body;
    const admin = await Admin.create({ email, password });

    res.status(201).json({
      _id: admin._id,
      email: admin.email,
      token: generateToken(admin._id),
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminProfile = (req, res) => {
  res.json({
    admin: {
      email: req.admin.email,
      avatarUrl: req.admin.avatarUrl,
    },
  });
};

export const updateAdminProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'A profile picture is required.' });
    }

    const admin = await Admin.findById(req.admin._id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

    const oldAvatarPublicId = admin.avatarPublicId;
    const uploadedAvatar = await uploadImageToCloudinary(
      req.file.buffer,
      'shop_admin_profiles'
    );
    admin.avatarUrl = uploadedAvatar.imageUrl;
    admin.avatarPublicId = uploadedAvatar.publicId;

    try {
      await admin.save();
    } catch (error) {
      await deleteImageFromCloudinary(uploadedAvatar.publicId);
      throw error;
    }

    if (oldAvatarPublicId) {
      await deleteImageFromCloudinary(oldAvatarPublicId);
    }

    res.json({
      admin: {
        email: admin.email,
        avatarUrl: admin.avatarUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};