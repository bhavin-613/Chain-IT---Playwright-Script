export class TokenError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'TokenError';
    this.status = status;
    this.body = body;
  }
}

function pick(obj, ...keys) {
  for (const key of keys) {
    if (obj && obj[key] !== undefined && obj[key] !== null) return obj[key];
  }
  return undefined;
}

// Accepts several response shapes because the docs and environments differ
// (accessToken vs access_token, expiresIn vs expires_in, optional `data` wrapper).
export function parseTokenResponse(payload, fallbackTtlSeconds) {
  const root = payload && typeof payload === 'object' && payload.data && typeof payload.data === 'object'
    ? payload.data
    : payload;
  const accessToken = pick(root, 'accessToken', 'access_token', 'token');
  if (typeof accessToken !== 'string' || accessToken.length === 0) {
    throw new TokenError('Token response did not contain an access token');
  }
  const expiresIn = Number(pick(root, 'expiresIn', 'expires_in'));
  const ttlSeconds = Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : fallbackTtlSeconds;
  return { accessToken, ttlSeconds };
}

// Builds the token request for the configured auth style.
//  - "body":  JSON { orgId, clientId, clientSecret, scopes }. Verified on the dev sandbox.
//  - "basic": HTTP Basic clientId:clientSecret + JSON { accessTokenScopes }. Shape from the production docs.
export function buildTokenRequest(config) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (config.tokenAuth === 'basic') {
    const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
    headers.Authorization = `Basic ${basic}`;
    return { headers, body: { accessTokenScopes: config.scopes } };
  }
  return {
    headers,
    body: {
      orgId: config.orgId,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      scopes: config.scopes,
    },
  };
}

// Gets and caches an M2M access token. Concurrent callers share one request.
export function createTokenService({ config, fetchImpl = fetch, now = Date.now }) {
  let cached = null; // { accessToken, expiresAt }
  let inFlight = null;

  function isFresh() {
    return cached && now() < cached.expiresAt - config.tokenRefreshSkewSeconds * 1000;
  }

  async function requestToken() {
    const { headers, body } = buildTokenRequest(config);

    let response;
    try {
      response = await fetchImpl(config.tokenUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new TokenError(`Could not reach token endpoint: ${err.message}`);
    }

    const text = await response.text();
    let parsed;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = text;
    }

    if (!response.ok) {
      throw new TokenError(`Token request failed with status ${response.status}`, {
        status: response.status,
        body: parsed,
      });
    }

    const { accessToken, ttlSeconds } = parseTokenResponse(parsed, config.tokenFallbackTtlSeconds);
    cached = { accessToken, expiresAt: now() + ttlSeconds * 1000 };
    return cached.accessToken;
  }

  return {
    // Returns a valid token. Concurrent callers share one request.
    async getToken({ forceRefresh = false } = {}) {
      if (!forceRefresh && isFresh()) return cached.accessToken;
      if (!inFlight) {
        inFlight = requestToken().finally(() => {
          inFlight = null;
        });
      }
      return inFlight;
    },

    // Safe summary for health/debug endpoints. Never includes the token itself.
    status() {
      return {
        hasToken: Boolean(cached),
        valid: Boolean(isFresh()),
        expiresAt: cached ? new Date(cached.expiresAt).toISOString() : null,
        scopes: config.scopes,
        tokenAuth: config.tokenAuth,
      };
    },

    clear() {
      cached = null;
    },
  };
}
