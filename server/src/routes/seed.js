import { Router } from 'express';
import { seedIfEmpty } from '../store/dataStore.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const result = await seedIfEmpty();
    res.status(result.seeded ? 201 : 200).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
