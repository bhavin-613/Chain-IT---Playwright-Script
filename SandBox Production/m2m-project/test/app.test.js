import test from 'node:test';
import assert from 'node:assert/strict';
import { createTokenService } from '../src/tokenService.js';
import { createClient } from '../src/chainitClient.js';
import { createApp } from '../src/app.js';
import { baseConfig, startMockServer, json } from './helpers.js';

async function startApp({ tokenHandler, apiHandler }) {
  const tokenServer = await startMockServer(tokenHandler);
  const apiServer = await startMockServer(apiHandler);
  const config = { ...baseConfig, tokenUrl: tokenServer.url, apiBaseUrl: `${apiServer.url}/public-api/v1` };
  const tokenService = createTokenService({ config });
  const client = createClient({ config, tokenService });
  const app = createApp({ client, tokenService });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    apiServer,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await tokenServer.close();
      await apiServer.close();
    },
  };
}

const okToken = (_call, res) => json(res, 200, { accessToken: 'secret-token-xyz', expiresIn: 3600 });

test('GET /health', async () => {
  const ctx = await startApp({ tokenHandler: okToken, apiHandler: (_c, res) => json(res, 200, {}) });
  try {
    const res = await fetch(`${ctx.url}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  } finally {
    await ctx.close();
  }
});

test('POST /kyc/invite validates the email', async () => {
  const ctx = await startApp({ tokenHandler: okToken, apiHandler: (_c, res) => json(res, 200, {}) });
  try {
    const res = await fetch(`${ctx.url}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    });
    assert.equal(res.status, 400);
    assert.equal(ctx.apiServer.calls.length, 0);
  } finally {
    await ctx.close();
  }
});

test('POST /kyc/invite forwards to the API and /token-status never leaks the token', async () => {
  const ctx = await startApp({
    tokenHandler: okToken,
    apiHandler: (_c, res) => json(res, 200, { inviteId: 'abc' }),
  });
  try {
    const res = await fetch(`${ctx.url}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'john.doe@example.com', firstName: 'John', unexpectedField: 'dropped' }),
    });
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), { inviteId: 'abc' });
    assert.equal(JSON.parse(ctx.apiServer.calls[0].bodyText).unexpectedField, undefined);

    const statusText = await (await fetch(`${ctx.url}/token-status`)).text();
    assert.ok(!statusText.includes('secret-token-xyz'));
    assert.equal(JSON.parse(statusText).hasToken, true);
  } finally {
    await ctx.close();
  }
});

test('upstream API failure is reported as 502 with the upstream status', async () => {
  const ctx = await startApp({
    tokenHandler: okToken,
    apiHandler: (_c, res) => json(res, 403, { message: 'insufficient scope' }),
  });
  try {
    const res = await fetch(`${ctx.url}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'john.doe@example.com' }),
    });
    assert.equal(res.status, 502);
    assert.equal((await res.json()).upstreamStatus, 403);
  } finally {
    await ctx.close();
  }
});

test('token failure is reported as 502 without secrets', async () => {
  const ctx = await startApp({
    tokenHandler: (_c, res) => json(res, 401, { message: 'invalid_client' }),
    apiHandler: (_c, res) => json(res, 200, {}),
  });
  try {
    const res = await fetch(`${ctx.url}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'john.doe@example.com' }),
    });
    const text = await res.text();
    assert.equal(res.status, 502);
    assert.ok(!text.includes(baseConfig.clientSecret));
    assert.equal(ctx.apiServer.calls.length, 0);
  } finally {
    await ctx.close();
  }
});

test('GET / serves the invite form with a strict CSP', async () => {
  const ctx = await startApp({ tokenHandler: okToken, apiHandler: (_c, res) => json(res, 200, {}) });
  try {
    const res = await fetch(`${ctx.url}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert.match(res.headers.get('content-security-policy'), /script-src 'self'/);
    const html = await res.text();
    assert.ok(html.includes('id="invite-form"'));
    assert.equal((await fetch(`${ctx.url}/form.js`)).status, 200);
  } finally {
    await ctx.close();
  }
});

test('invitedBy always comes from the server sender id, not the request', async () => {
  const tokenServer = await startMockServer(okToken);
  const apiServer = await startMockServer((_c, res) => json(res, 200, { ok: true }));
  const config = { ...baseConfig, tokenUrl: tokenServer.url, apiBaseUrl: `${apiServer.url}/public-api/v1` };
  const tokenService = createTokenService({ config });
  const client = createClient({ config, tokenService });
  const app = createApp({ client, tokenService, senderId: '99999999-8888-7777-6666-555555555555', hostedUiAppId: '6ef7464c-38e7-41c9-9610-3a79842201c9' });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ' a@b.co ',
        firstName: ' Jo ',
        lastName: 'Doe',
        phone: '',
        invitedBy: 'attacker-chosen',
      }),
    });
    assert.equal(res.status, 201);
    const sent = JSON.parse(apiServer.calls[0].bodyText);
    assert.equal(sent.invitedBy, '99999999-8888-7777-6666-555555555555');
    assert.equal(sent.hostedUIAppId, '6ef7464c-38e7-41c9-9610-3a79842201c9');
    assert.equal(sent.email, 'a@b.co');
    assert.equal(sent.firstName, 'Jo');
    assert.equal(sent.phone, undefined);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await tokenServer.close();
    await apiServer.close();
  }
});

test('POST /kyc/invite is rate limited per client', async () => {
  const tokenServer = await startMockServer(okToken);
  const apiServer = await startMockServer((_c, res) => json(res, 200, {}));
  const config = { ...baseConfig, tokenUrl: tokenServer.url, apiBaseUrl: `${apiServer.url}/public-api/v1` };
  const tokenService = createTokenService({ config });
  const client = createClient({ config, tokenService });
  const app = createApp({ client, tokenService, inviteRateLimit: { windowMs: 60_000, max: 2 } });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const url = `http://127.0.0.1:${server.address().port}/kyc/invite`;
    const send = () => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.co' }),
    });
    assert.equal((await send()).status, 201);
    assert.equal((await send()).status, 201);
    const limited = await send();
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get('retry-after'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await tokenServer.close();
    await apiServer.close();
  }
});

test('rejects over-long or non-string name fields', async () => {
  const ctx = await startApp({ tokenHandler: okToken, apiHandler: (_c, res) => json(res, 200, {}) });
  try {
    const res = await fetch(`${ctx.url}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.co', firstName: { x: 1 } }),
    });
    assert.equal(res.status, 400);
    assert.equal(ctx.apiServer.calls.length, 0);
  } finally {
    await ctx.close();
  }
});


test('phone is normalized, and invalid phone numbers are rejected before calling the API', async () => {
  const ctx = await startApp({ tokenHandler: okToken, apiHandler: (_c, res) => json(res, 200, { ok: true }) });
  try {
    const post = (phone) => fetch(`${ctx.url}/kyc/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.co', firstName: 'A', lastName: 'B', phone }),
    });
    const bad = await post('abc');
    assert.equal(bad.status, 400);
    assert.equal(ctx.apiServer.calls.length, 0);

    const good = await post('+91 98765-43210');
    assert.equal(good.status, 201);
    assert.equal(JSON.parse(ctx.apiServer.calls[0].bodyText).phone, '+919876543210');
  } finally {
    await ctx.close();
  }
});
