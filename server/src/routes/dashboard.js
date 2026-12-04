import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getDashboardSummary, listDevelopers } from '../store/dataStore.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', async (req, res, next) => {
  try {
    const { projectId, developerId } = req.query;
    const summary = await getDashboardSummary({
      user: req.user,
      developerId,
      projectId
    });
    res.json(summary);
  } catch (error) {
    next(error);
  }
});

router.get('/developers', requireRole('manager', 'admin'), async (req, res, next) => {
  try {
    const developers = await listDevelopers();
    res.json(developers);
  } catch (error) {
    next(error);
  }
});

export default router;
