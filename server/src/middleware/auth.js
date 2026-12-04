import jwt from 'jsonwebtoken';
import { findUserById } from '../store/dataStore.js';

function getJwtSecret() {
  return process.env.JWT_SECRET?.trim() || 'sprintpulse-dev-secret-change-in-production';
}

export function signAuthToken(user) {
  const payload = {
    userId: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '30d' });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await findUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is disabled. Contact an administrator.' });
    }

    req.user = {
      userId: String(user._id),
      role: user.role,
      name: user.name,
      email: user.email
    };
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    next(error);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied for your role' });
    }
    next();
  };
}
