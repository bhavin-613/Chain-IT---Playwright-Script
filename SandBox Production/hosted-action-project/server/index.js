import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadServerConfig } from './config.js';
import { createApp } from './app.js';

const here = path.dirname(fileURLToPath(import.meta.url));

let config;
try {
  config = loadServerConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

// In production the built frontend (dist/) is served from the same origin as /api.
const staticDir = path.join(here, '..', 'dist');

createApp({ config, staticDir }).listen(config.port, () => {
  console.log(`Hosted Action server listening on port ${config.port}`);
});
