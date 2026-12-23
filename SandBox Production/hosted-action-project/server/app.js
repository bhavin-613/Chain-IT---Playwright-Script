import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// Fixed-window rate limiter keyed by client IP. In-memory: fine for one instance.
function createRateLimiter({ windowMs, max, now }) {
  const hits = new Map();
  return (key) => {
    const t = now();
    const entry = hits.get(key);
    if (!entry || t >= entry.resetAt) {
      hits.set(key, { count: 1, resetAt: t + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}

// Backend-for-frontend: creates the Hosted UI session on the server so the client
// secret never reaches the browser. Also serves the built frontend from the same
// origin when `staticDir` is provided.
export function createApp({
  config,
  fetchImpl = fetch,
  staticDir,
  rateLimit = { windowMs: 60_000, max: 30 },
  now = Date.now,
}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy === true);

  app.use((_req, res, next) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
    next();
  });

  const allowed = new Set(config.allowedOrigins ?? []);
  const allowRequest = createRateLimiter({ ...rateLimit, now });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // The session route is called from the browser, so the request must come from an
  // allowlisted origin. Server-to-server or unknown callers are refused.
  function requireAllowedOrigin(req, res, next) {
    const origin = req.get('Origin');
    if (!origin || !allowed.has(origin)) {
      return res.status(403).json({ error: 'Origin not allowed' });
    }
    return next();
  }

  function rateLimitSessions(req, res, next) {
    if (!allowRequest(req.ip ?? 'unknown')) {
      res.setHeader('Retry-After', String(Math.ceil(rateLimit.windowMs / 1000)));
      return res.status(429).json({ error: 'Too many requests' });
    }
    return next();
  }

  app.post(
    '/api/hosted-auth/client-session',
    requireAllowedOrigin,
    rateLimitSessions,
    async (_req, res) => {
      if (!config.clientId || !config.clientSecret || !config.apiBaseUrl) {
        return res.status(500).json({ error: 'Server configuration is incomplete' });
      }

      let upstream;
      try {
        upstream = await fetchImpl(`${config.apiBaseUrl}/users/v1/hosted-auth/client-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: config.clientId, clientSecret: config.clientSecret }),
        });
      } catch {
        return res.status(502).json({ error: 'Could not reach the verification session endpoint' });
      }

      const text = await upstream.text();
      let body;
      try {
        body = text ? JSON.parse(text) : {};
      } catch {
        body = {};
      }

      if (!upstream.ok) {
        // Never echo request credentials or the upstream body.
        const status = upstream.status === 401 || upstream.status === 403 ? upstream.status : 502;
        return res.status(status).json({
          error: 'The verification service rejected the session request',
          upstreamStatus: upstream.status,
        });
      }
      return res.status(upstream.status).json(body);
    },
  );

  // Unknown API routes stay JSON; they must never fall through to index.html.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (staticDir && existsSync(staticDir)) {
    app.use(express.static(staticDir, { index: false }));
    // Client-side routes (for example /a) return the SPA entry point.
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return app;
}
