// Live check against your real sandbox: fetches a token and prints a safe summary.
// Usage: npm run smoke
import 'dotenv/config';
import { loadConfig } from '../src/config.js';
import { createTokenService } from '../src/tokenService.js';

try {
  const config = loadConfig();
  const tokenService = createTokenService({ config });
  await tokenService.getToken();
  console.log('Token obtained OK');
  console.log(JSON.stringify(tokenService.status(), null, 2));
} catch (err) {
  console.error('Smoke test failed:', err.message);
  if (err.status) console.error('HTTP status:', err.status);
  if (err.body !== undefined) console.error('Response body:', JSON.stringify(err.body));
  process.exit(1);
}
