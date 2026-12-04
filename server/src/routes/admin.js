import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { listUsers, updateUserRole, updateUserStatus } from '../store/dataStore.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/users', async (req, res, next) => {
  try {
    const users = await listUsers();
    res.json(users);
  } catch (error) {
    next(error);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body || {};
    const updated = await updateUserRole(req.params.id, role, req.user.userId);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const { isActive } = req.body || {};
    const updated = await updateUserStatus(req.params.id, isActive, req.user.userId);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

export default router;
