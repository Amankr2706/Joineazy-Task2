import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initDb, resetDb } from './db.js';
import { errorHandler, requireAuth, wrap } from './http.js';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/student.js';
import adminRoutes from './routes/admin.js';

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  console.error('Missing DATABASE_URL or JWT_SECRET. Copy .env.example to .env.');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req, res) =>
  res.json({ ok: true, message: 'Joineazy API is running. Try /api/health' }),
);
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);
// Demo helper: restore the original demo data (any signed-in user).
app.post(
  '/api/reset',
  requireAuth,
  wrap(async (_req, res) => {
    await resetDb();
    res.json({ ok: true });
  }),
);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Not found.' }));
app.use(errorHandler);

/** The database may still be starting (Docker), so retry a few times. */
async function start() {
  for (let attempt = 1; attempt <= 15; attempt++) {
    try {
      await initDb();
      break;
    } catch (err) {
      if (attempt === 15) throw err;
      console.log(`Waiting for database (${attempt}/15): ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
