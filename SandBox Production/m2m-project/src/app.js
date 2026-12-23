import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { ApiError } from './chainitClient.js';
import { TokenError } from './tokenService.js';
import { logger } from './logger.js';

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?\d{7,15}$/;

// Optional string field: trimmed, length-capped, empty becomes undefined.
function cleanText(value, max) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > max) return null;
  return trimmed === '' ? undefined : trimmed;
}

// senderId: value for "invitedBy". It is always set on the server, never taken from the form.
export function createApp({ client, tokenService, senderId, hostedUiAppId, inviteRateLimit = { windowMs: 60_000, max: 10 }, now = Date.now }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'",
    );
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  // Invite form served at "/". Static assets live in ./public.
  app.get('/', (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });
  app.use(express.static(PUBLIC_DIR, { index: false }));

  // Fixed-window limit per client IP so the endpoint cannot be used to spam emails.
  const hits = new Map();
  function inviteLimiter(req, res, next) {
    const key = req.ip ?? 'unknown';
    const t = now();
    let entry = hits.get(key);
    if (!entry || t >= entry.resetAt) {
      entry = { count: 0, resetAt: t + inviteRateLimit.windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > inviteRateLimit.max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - t) / 1000)));
      return res.status(429).json({ error: 'Too many requests' });
    }
    return next();
  }

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Shows whether a token is cached and when it expires. Never returns the token.
  app.get('/token-status', (_req, res) => {
    res.json(tokenService.status());
  });

  app.post('/kyc/invite', inviteLimiter, async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      if (email.length > 254 || !EMAIL.test(email)) {
        return res.status(400).json({ error: 'A valid "email" is required' });
      }
      const firstName = cleanText(body.firstName, 100);
      const lastName = cleanText(body.lastName, 100);
      const rawPhone = cleanText(body.phone, 32);
      if (firstName === null || lastName === null || rawPhone === null) {
        return res.status(400).json({ error: 'Invalid name or phone value' });
      }
      // Phone is optional: strip formatting, then require an optional "+" and 7-15 digits.
      const phone = rawPhone === undefined ? undefined : rawPhone.replace(/[\s().-]/g, '');
      if (phone !== undefined && !PHONE.test(phone)) {
        return res.status(400).json({ error: 'Phone number must be digits with the country code' });
      }
      const invitedBy = senderId || undefined;
      const result = await client.createKycInvite({
        email,
        firstName,
        lastName,
        phone,
        invitedBy,
        hostedUIAppId: hostedUiAppId || undefined,
      });
      return res.status(201).json(result ?? { ok: true });
    } catch (err) {
      return next(err);
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof TokenError) {
      logger.error('Token request failed', { status: err.status, message: err.message });
      return res.status(502).json({ error: 'Could not obtain access token', upstreamStatus: err.status ?? null });
    }
    if (err instanceof ApiError) {
      logger.error('Verification service call failed', { status: err.status, message: err.message });
      return res.status(502).json({ error: 'Verification service call failed', upstreamStatus: err.status, details: err.body ?? null });
    }
    logger.error('Unexpected error', { message: err.message });
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
