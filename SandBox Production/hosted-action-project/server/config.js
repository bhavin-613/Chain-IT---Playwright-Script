function isLocalHost(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(url);
}

// Parses an origin such as "https://kyc.example.com". Rejects paths, trailing slashes,
// and anything that isn't a plain origin, because the allowlist compares exact strings.
// http://localhost origins are accepted only when allowLocalhost is set (local testing).
function parseOrigin(value, allowLocalhost) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`ALLOWED_ORIGINS contains an invalid origin: ${value}`);
  }
  if (url.origin !== value) {
    throw new Error(`ALLOWED_ORIGINS entries must be plain origins with no path or slash: ${value}`);
  }
  const localOk = allowLocalhost && url.protocol === 'http:' && isLocalHost(value);
  if (url.protocol !== 'https:' && !localOk) {
    throw new Error(`ALLOWED_ORIGINS entries must use https (localhost only when ALLOW_LOCALHOST_ORIGINS=true): ${value}`);
  }
  return url.origin;
}

// Production-only configuration. Fails fast so the server never starts half-configured.
export function loadServerConfig(env = process.env) {
  const clientId = (env.CHAINIT_HOSTED_ACTION_CLIENT_ID ?? '').trim();
  const clientSecret = (env.CHAINIT_HOSTED_ACTION_CLIENT_SECRET ?? '').trim();
  const apiBaseUrl = (env.CHAINIT_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const originsRaw = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);

  const missing = [];
  if (!clientId) missing.push('CHAINIT_HOSTED_ACTION_CLIENT_ID');
  if (!clientSecret) missing.push('CHAINIT_HOSTED_ACTION_CLIENT_SECRET');
  if (!apiBaseUrl) missing.push('CHAINIT_API_BASE_URL');
  if (originsRaw.length === 0) missing.push('ALLOWED_ORIGINS');
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}.`);
  }

  if (!/^https:\/\//i.test(apiBaseUrl)) {
    throw new Error('CHAINIT_API_BASE_URL must use https.');
  }
  if (isLocalHost(apiBaseUrl)) {
    throw new Error('CHAINIT_API_BASE_URL must not point at localhost.');
  }

  // Local testing only. Off by default, so production stays https-only.
  const allowLocalhost = (env.ALLOW_LOCALHOST_ORIGINS ?? '').trim().toLowerCase() === 'true';
  const allowedOrigins = originsRaw.map((o) => parseOrigin(o, allowLocalhost));
  const port = Number.parseInt(env.PORT ?? env.SERVER_PORT ?? '8080', 10);

  return {
    clientId,
    clientSecret,
    apiBaseUrl,
    allowedOrigins,
    port: Number.isFinite(port) ? port : 8080,
    // Set to "true" only when the app runs behind a trusted reverse proxy, so the rate
    // limiter sees the client IP and not the proxy's IP.
    trustProxy: env.TRUST_PROXY === 'true',
  };
}
