import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';

const ALLOWED = 'https://kyc.example.com';

const config = {
  clientId: 'action-client-id',
  clientSecret: 'action-secret-value',
  apiBaseUrl: 'https://upstream.test',
  allowedOrigins: [ALLOWED],
  trustProxy: false,
};

function mockFetch(status, payload) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return { fetchImpl, calls };
}

async function withServer(app, fn) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const sessionPost = (base, origin) =>
  fetch(`${base}/api/hosted-auth/client-session`, {
    method: 'POST',
    headers: origin ? { Origin: origin } : {},
  });

test('POST /api/hosted-auth/client-session forwards the credentials server-side for an allowed origin', async () => {
  const { fetchImpl, calls } = mockFetch(201, { sessionId: 's1', sessionSignature: 'sig', expiresIn: 600 });
  await withServer(createApp({ config, fetchImpl }), async (base) => {
    const res = await sessionPost(base, ALLOWED);
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), { sessionId: 's1', sessionSignature: 'sig', expiresIn: 600 });
  });
  assert.equal(calls[0].url, 'https://upstream.test/users/v1/hosted-auth/client-session');
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    clientId: 'action-client-id',
    clientSecret: 'action-secret-value',
  });
});

test('a request with no Origin header is refused and the API is not called', async () => {
  const { fetchImpl, calls } = mockFetch(201, {});
  await withServer(createApp({ config, fetchImpl }), async (base) => {
    const res = await sessionPost(base, null);
    assert.equal(res.status, 403);
  });
  assert.equal(calls.length, 0);
});

test('a request from a non-allowlisted origin is refused and the API is not called', async () => {
  const { fetchImpl, calls } = mockFetch(201, {});
  await withServer(createApp({ config, fetchImpl }), async (base) => {
    const res = await sessionPost(base, 'https://evil.example');
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { error: 'Origin not allowed' });
  });
  assert.equal(calls.length, 0);
});

test('upstream rejection is returned without echoing the secret', async () => {
  const { fetchImpl } = mockFetch(401, { message: 'invalid_client action-secret-value' });
  await withServer(createApp({ config, fetchImpl }), async (base) => {
    const res = await sessionPost(base, ALLOWED);
    const text = await res.text();
    assert.equal(res.status, 401);
    assert.ok(!text.includes('action-secret-value'));
  });
});

test('network failure to the API is a 502', async () => {
  const fetchImpl = async () => {
    throw new Error('ECONNREFUSED');
  };
  await withServer(createApp({ config, fetchImpl }), async (base) => {
    const res = await sessionPost(base, ALLOWED);
    assert.equal(res.status, 502);
  });
});

test('the session route rejects GET', async () => {
  const { fetchImpl, calls } = mockFetch(201, {});
  await withServer(createApp({ config, fetchImpl }), async (base) => {
    const res = await fetch(`${base}/api/hosted-auth/client-session`, { headers: { Origin: ALLOWED } });
    assert.equal(res.status, 404);
  });
  assert.equal(calls.length, 0);
});

test('requests beyond the rate limit get 429', async () => {
  const { fetchImpl, calls } = mockFetch(201, { sessionId: 's' });
  const app = createApp({ config, fetchImpl, rateLimit: { windowMs: 60_000, max: 2 } });
  await withServer(app, async (base) => {
    assert.equal((await sessionPost(base, ALLOWED)).status, 201);
    assert.equal((await sessionPost(base, ALLOWED)).status, 201);
    const limited = await sessionPost(base, ALLOWED);
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get('retry-after'));
  });
  assert.equal(calls.length, 2);
});

test('serves the built SPA for client-side routes such as /a', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hui-dist-'));
  await writeFile(path.join(dir, 'index.html'), '<!doctype html><div id="root"></div>');
  const { fetchImpl } = mockFetch(201, {});
  await withServer(createApp({ config, fetchImpl, staticDir: dir }), async (base) => {
    const res = await fetch(`${base}/a?code=abc`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /id="root"/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  });
});

test('unknown API routes stay JSON and do not return index.html', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hui-dist-'));
  await writeFile(path.join(dir, 'index.html'), '<!doctype html><div id="root"></div>');
  const { fetchImpl } = mockFetch(201, {});
  await withServer(createApp({ config, fetchImpl, staticDir: dir }), async (base) => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Not found' });
  });
});
