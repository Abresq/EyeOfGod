import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

import { loadEnvFile } from './util/loadEnv.js';
import { flightsRouter } from './routes/flights.js';
import { shipsRouter } from './routes/ships.js';
import { startOpenSkyPolling } from './services/openskyClient.js';
import { startAISHubPolling } from './services/aishubClient.js';

loadEnvFile();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'eye-of-god-backend' });
});

app.use('/api/flights', flightsRouter);
app.use('/api/ships', shipsRouter);

// En produccion, el backend tambien sirve el build estatico del frontend
// para poder desplegar todo como una sola app en Coolify.
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
  console.log(`[server] sirviendo frontend estatico desde ${frontendDist}`);
} else {
  console.log('[server] no se encontro frontend/dist - modo solo API (usa el dev server de Vite aparte)');
}

app.listen(PORT, () => {
  console.log(`[server] Eye of God backend escuchando en el puerto ${PORT}`);
  startOpenSkyPolling();
  startAISHubPolling();
});
