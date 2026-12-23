import 'dotenv/config';
import { loadConfig } from './config.js';
import { createTokenService } from './tokenService.js';
import { createClient } from './chainitClient.js';
import { createApp } from './app.js';
import { logger } from './logger.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const tokenService = createTokenService({ config });
const client = createClient({ config, tokenService });
const app = createApp({ client, tokenService, senderId: config.senderId, hostedUiAppId: config.hostedUiAppId });

app.listen(config.port, () => {
  logger.info('M2M server listening', {
    port: config.port,
    tokenUrl: config.tokenUrl,
    apiBaseUrl: config.apiBaseUrl,
    scopes: config.scopes,
  });
});
