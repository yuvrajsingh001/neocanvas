import './env.js';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authRouter } from './routes/auth.js';
import { framesRouter } from './routes/frames.js';
import { mediaRouter } from './routes/media.js';
import { aiRouter } from './routes/ai.js';
import { billingRouter } from './routes/billing.js';
import { internalRouter } from './routes/internal.js';
import { otaRouter } from './routes/ota.js';
import { artRouter, ensureCatalogSeeded } from './routes/art.js';
import { weatherRouter } from './routes/weather.js';
import { backupRouter } from './routes/backup.js';
import { initDb, dbPath, dbDriver } from './db.js';
import { premiumArtCollectionsEnabled, premiumGateEnabled } from './billing/entitlements.js';
import { startAiWorker } from './ai/worker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const dataDir = path.join(root, 'data');
const uploadsDir = path.join(dataDir, 'uploads');
const derivedDir = path.join(dataDir, 'derived');
const aiDir = path.join(dataDir, 'ai');
const otaDir = path.join(dataDir, 'ota');

for (const d of [dataDir, uploadsDir, derivedDir, aiDir, otaDir]) {
  fs.mkdirSync(d, { recursive: true });
}

initDb();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/files', express.static(dataDir));

app.use((req, _res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  }
  next();
});

app.get('/health', (_req, res) =>
  res.json({
    ok: true,
    service: 'frame-backend',
    publicBase: process.env.PUBLIC_BASE_URL,
    aiProvider: process.env.AI_PROVIDER || 'mock',
    falKey: Boolean(process.env.FAL_KEY),
    dbDriver,
    sqlitePath: dbDriver === 'sqlite' ? dbPath : undefined,
    premiumGate: premiumGateEnabled(),
    premiumArtCollections: premiumArtCollectionsEnabled(),
  })
);

app.use('/api/auth', authRouter);
app.use('/api/frames', framesRouter);
app.use('/api/media', mediaRouter);
app.use('/api/ai', aiRouter);
app.use('/api/billing', billingRouter);
app.use('/api/internal', internalRouter);
app.use('/api/ota', otaRouter);
app.use('/api/art', artRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/backup', backupRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Frame backend on http://localhost:${port}`);
  console.log(`[db] ${dbDriver} path=${dbPath} premiumGate=${premiumGateEnabled()}`);
  startAiWorker();
  ensureCatalogSeeded().catch((e) => console.error('[art] seed failed', e.message));
});

export { uploadsDir, derivedDir, aiDir, otaDir, dataDir };
