import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  addProjectAttachment,
  createProject,
  deleteProjectAttachment,
  listProjects,
  updateProject
} from '../store/dataStore.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const projects = await listProjects({
      user: req.user,
      developerId: req.query.developerId
    });
    res.json(projects);
  } catch (error) {
    next(error);
  }
});

router.post('/', requireRole('developer'), async (req, res, next) => {
  try {
    const project = await createProject(req.body, req.user);
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireRole('developer'), async (req, res, next) => {
  try {
    const project = await updateProject(req.params.id, req.body, req.user);
    res.json(project);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/attachments', requireRole('developer'), async (req, res, next) => {
  try {
    const project = await addProjectAttachment(req.params.id, req.user, req.body);
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
});

router.delete(
  '/:id/attachments/:attachmentId',
  requireRole('developer'),
  async (req, res, next) => {
    try {
      const project = await deleteProjectAttachment(
        req.params.id,
        req.params.attachmentId,
        req.user
      );
      res.json(project);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
