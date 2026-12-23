const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_AUTH_STYLES = ['body', 'basic'];

function toInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function isLocalHost(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(url);
}

// Production-only configuration. Every API URL must be HTTPS and must not point
// at localhost. The token auth style must be set explicitly: the production docs
// describe Basic auth, while the dev sandbox takes a JSON body with orgId.
export function loadConfig(env = process.env) {
  const tokenAuth = (env.CHAINIT_TOKEN_AUTH ?? '').trim().toLowerCase();
  if (!tokenAuth) {
    throw new Error('CHAINIT_TOKEN_AUTH is required ("body" or "basic").');
  }
  if (!TOKEN_AUTH_STYLES.includes(tokenAuth)) {
    throw new Error('CHAINIT_TOKEN_AUTH must be "body" or "basic".');
  }

  const required = [
    'CHAINIT_CLIENT_ID',
    'CHAINIT_CLIENT_SECRET',
    'CHAINIT_TOKEN_URL',
    'CHAINIT_API_BASE_URL',
    'CHAINIT_SCOPES',
  ];
  if (tokenAuth === 'body') required.push('CHAINIT_ORG_ID');

  const missing = required.filter((key) => !env[key] || !String(env[key]).trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy .env.example to .env and fill them in.',
    );
  }

  const orgId = (env.CHAINIT_ORG_ID ?? '').trim();
  if (orgId && !UUID.test(orgId)) {
    throw new Error('CHAINIT_ORG_ID must be a UUID.');
  }

  const senderId = (env.CHAINIT_SENDER_ID ?? '').trim();
  if (senderId && !UUID.test(senderId)) {
    throw new Error('CHAINIT_SENDER_ID must be a UUID.');
  }

  // Hosted Action application ID (a UUID, not the clientId). Sent as "hostedUIAppId" so the
  // invite email link resolves to your Action page instead of the default app flow.
  const hostedUiAppId = (env.CHAINIT_HOSTED_UI_APP_ID ?? '').trim();
  if (hostedUiAppId && !UUID.test(hostedUiAppId)) {
    throw new Error('CHAINIT_HOSTED_UI_APP_ID must be a UUID.');
  }

  const tokenUrl = env.CHAINIT_TOKEN_URL.trim();
  const apiBaseUrl = env.CHAINIT_API_BASE_URL.trim().replace(/\/+$/, '');
  for (const [name, url] of [
    ['CHAINIT_TOKEN_URL', tokenUrl],
    ['CHAINIT_API_BASE_URL', apiBaseUrl],
  ]) {
    if (!/^https:\/\//i.test(url)) {
      throw new Error(`${name} must use https.`);
    }
    if (isLocalHost(url)) {
      throw new Error(`${name} must not point at localhost.`);
    }
  }

  const scopes = env.CHAINIT_SCOPES.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (scopes.length === 0) {
    throw new Error('CHAINIT_SCOPES must contain at least one scope.');
  }

  return {
    tokenAuth,
    orgId,
    senderId,
    hostedUiAppId,
    clientId: env.CHAINIT_CLIENT_ID.trim(),
    clientSecret: env.CHAINIT_CLIENT_SECRET.trim(),
    tokenUrl,
    apiBaseUrl,
    scopes,
    port: toInt(env.PORT, 3000),
    tokenFallbackTtlSeconds: toInt(env.CHAINIT_TOKEN_FALLBACK_TTL_SECONDS, 86400),
    tokenRefreshSkewSeconds: toInt(env.CHAINIT_TOKEN_REFRESH_SKEW_SECONDS, 60),
  };
}
