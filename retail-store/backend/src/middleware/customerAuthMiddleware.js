import jwt from 'jsonwebtoken';
import Customer from '../models/customer.js';

export const protectCustomer = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Sign in to continue' });
  }

  let decoded;
  try {
    const token = authHeader.slice('Bearer '.length);
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
  }

  if (decoded.type !== 'customer') {
    return res.status(401).json({ message: 'Customer authorization required' });
  }

  try {
    const customer = await Customer.findById(decoded.id).select('email name emailVerified');
    if (!customer || !customer.emailVerified) {
      return res.status(401).json({ message: 'Customer account is unavailable' });
    }

    req.customer = customer;
    next();
  } catch (error) {
    next(error);
  }
};
