import express from 'express';
import cors from 'cors';
import { connectDB, isMongoMode } from './config/db.js';
import { ensureAdminSeeded } from './store/dataStore.js';
import authRouter from './routes/auth.js';
import adminRouter from './routes/admin.js';
import projectsRouter from './routes/projects.js';
import tasksRouter from './routes/tasks.js';
import dashboardRouter from './routes/dashboard.js';
import seedRouter from './routes/seed.js';

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((origin) =>
      origin.trim().replace(/\/$/, '')
    )
  : '*';

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']
  })
);
app.use(express.json());

app.use(async (req, res, next) => {
  try {
    await connectDB();
    await ensureAdminSeeded();
    next();
  } catch (error) {
    next(error);
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    storage: isMongoMode() ? 'mongodb' : 'in-memory',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/seed', seedRouter);

app.use((err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate record conflict' });
  }
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: err.message || 'Internal server error'
  });
});

export default app;
