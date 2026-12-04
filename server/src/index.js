import 'dotenv/config';
import app from './app.js';
import { connectDB, isMongoMode } from './config/db.js';
import { ensureAdminSeeded } from './store/dataStore.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await connectDB();
    await ensureAdminSeeded();
    app.listen(PORT, () => {
      const mode = isMongoMode() ? 'MongoDB' : 'In-Memory Fallback';
      console.log(`Server listening on http://localhost:${PORT} (${mode})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

start();
