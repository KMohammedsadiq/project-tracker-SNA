import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth, signAuthToken } from '../middleware/auth.js';
import { createDeveloperUser, findUserByEmail, findUserById } from '../store/dataStore.js';

const router = Router();

router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const user = await createDeveloperUser({ name, email, password });
    const token = signAuthToken(user);

    res.status(201).json({
      token,
      user: {
        userId: user._id,
        role: user.role,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role: selectedRole } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await findUserByEmail(cleanEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passwordMatches = await bcrypt.compare(rawPassword, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is disabled. Contact an administrator.' });
    }

    if (selectedRole) {
      const normalizedRole = String(selectedRole).toLowerCase();
      if (normalizedRole === 'manager') {
        if (!['manager', 'admin'].includes(user.role)) {
          return res.status(403).json({
            error: 'This account is a Developer account. Please select Developer to sign in.'
          });
        }
      } else if (normalizedRole === 'developer') {
        if (user.role !== 'developer') {
          return res.status(403).json({
            error: 'This account is not a Developer account. Please select Manager to sign in.'
          });
        }
      } else if (normalizedRole === 'admin') {
        if (user.role !== 'admin') {
          return res.status(403).json({ error: 'Administrator privileges required' });
        }
      } else {
        return res.status(400).json({ error: 'Invalid login role selection' });
      }
    }

    const token = signAuthToken(user);
    res.json({
      token,
      user: {
        userId: String(user._id),
        role: user.role,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await findUserById(req.user.userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    res.json({
      userId: String(user._id),
      role: user.role,
      name: user.name,
      email: user.email,
      isActive: user.isActive
    });
  } catch (error) {
    next(error);
  }
});

export default router;
