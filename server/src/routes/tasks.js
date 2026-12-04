import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  addTaskAttachment,
  createTask,
  deleteTask,
  deleteTaskAttachment,
  listTasks,
  updateTask
} from '../store/dataStore.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { developerId, projectId, status, priority, search } = req.query;
    const tasks = await listTasks({
      user: req.user,
      developerId,
      projectId,
      status,
      priority,
      search
    });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

router.post('/', requireRole('developer'), async (req, res, next) => {
  try {
    const task = await createTask(req.body, req.user);
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireRole('developer'), async (req, res, next) => {
  try {
    const task = await updateTask(req.params.id, req.body, req.user);
    res.json(task);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireRole('developer'), async (req, res, next) => {
  try {
    const result = await deleteTask(req.params.id, req.user);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/attachments', requireRole('developer'), async (req, res, next) => {
  try {
    const task = await addTaskAttachment(req.params.id, req.user, req.body);
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

router.delete(
  '/:id/attachments/:attachmentId',
  requireRole('developer'),
  async (req, res, next) => {
    try {
      const task = await deleteTaskAttachment(
        req.params.id,
        req.params.attachmentId,
        req.user
      );
      res.json(task);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
