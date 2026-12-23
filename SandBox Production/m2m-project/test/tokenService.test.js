import test from 'node:test';
import assert from 'node:assert/strict';
import { createTokenService, TokenError, parseTokenResponse } from '../src/tokenService.js';
import { baseConfig, startMockServer, json } from './helpers.js';

test('body style: sends orgId, clientId, clientSecret and scopes in the JSON body', async () => {
  const server = await startMockServer((_call, res) => json(res, 200, { accessToken: 'tok-1', expiresIn: 3600 }));
  try {
    const service = createTokenService({ config: { ...baseConfig, tokenUrl: `${server.url}/v1/auth/token` } });
    assert.equal(await service.getToken(), 'tok-1');

    const call = server.calls[0];
    assert.equal(call.method, 'POST');
    assert.equal(call.url, '/v1/auth/token');
    assert.equal(call.headers.authorization, undefined);
    assert.deepEqual(JSON.parse(call.bodyText), {
      orgId: baseConfig.orgId,
      clientId: baseConfig.clientId,
      clientSecret: baseConfig.clientSecret,
      scopes: baseConfig.scopes,
    });
  } finally {
    await server.close();
  }
});

test('basic style: sends Basic auth and accessTokenScopes, with no secret in the body', async () => {
  const server = await startMockServer((_call, res) => json(res, 200, { accessToken: 'tok-b', expiresIn: 3600 }));
  try {
    const config = { ...baseConfig, tokenAuth: 'basic', tokenUrl: server.url };
    const service = createTokenService({ config });
    assert.equal(await service.getToken(), 'tok-b');

    const call = server.calls[0];
    const expectedBasic = Buffer.from('test-client-id:super-secret-value').toString('base64');
    assert.equal(call.headers.authorization, `Basic ${expectedBasic}`);
    assert.deepEqual(JSON.parse(call.bodyText), { accessTokenScopes: baseConfig.scopes });
    assert.ok(!call.bodyText.includes(baseConfig.clientSecret));
  } finally {
    await server.close();
  }
});

test('caches the token until it is close to expiry', async () => {
  let clock = 1_000_000;
  const server = await startMockServer((_call, res, n) => json(res, 200, { accessToken: `tok-${n}`, expiresIn: 3600 }));
  try {
    const service = createTokenService({
      config: { ...baseConfig, tokenUrl: server.url },
      now: () => clock,
    });
    assert.equal(await service.getToken(), 'tok-1');
    assert.equal(await service.getToken(), 'tok-1');
    assert.equal(server.calls.length, 1);

    clock += (3600 - 30) * 1000; // inside the 60s refresh window
    assert.equal(await service.getToken(), 'tok-2');
    assert.equal(server.calls.length, 2);
  } finally {
    await server.close();
  }
});

test('concurrent callers share a single token request', async () => {
  const server = await startMockServer((_call, res) => {
    setTimeout(() => json(res, 200, { accessToken: 'shared', expiresIn: 3600 }), 30);
  });
  try {
    const service = createTokenService({ config: { ...baseConfig, tokenUrl: server.url } });
    const tokens = await Promise.all([service.getToken(), service.getToken(), service.getToken()]);
    assert.deepEqual(tokens, ['shared', 'shared', 'shared']);
    assert.equal(server.calls.length, 1);
  } finally {
    await server.close();
  }
});

test('forceRefresh bypasses the cache', async () => {
  const server = await startMockServer((_call, res, n) => json(res, 200, { accessToken: `tok-${n}`, expiresIn: 3600 }));
  try {
    const service = createTokenService({ config: { ...baseConfig, tokenUrl: server.url } });
    await service.getToken();
    assert.equal(await service.getToken({ forceRefresh: true }), 'tok-2');
  } finally {
    await server.close();
  }
});

test('wrong credentials raise TokenError and never leak the secret', async () => {
  const server = await startMockServer((_call, res) => json(res, 401, { message: 'invalid_client' }));
  try {
    const service = createTokenService({ config: { ...baseConfig, tokenUrl: server.url } });
    await assert.rejects(service.getToken(), (err) => {
      assert.ok(err instanceof TokenError);
      assert.equal(err.status, 401);
      assert.ok(!err.message.includes(baseConfig.clientSecret));
      assert.ok(!JSON.stringify(err.body).includes(baseConfig.clientSecret));
      return true;
    });
    assert.equal(service.status().hasToken, false);
  } finally {
    await server.close();
  }
});

test('an unreachable token endpoint becomes a TokenError', async () => {
  const service = createTokenService({ config: { ...baseConfig, tokenUrl: 'http://127.0.0.1:1/token' } });
  await assert.rejects(service.getToken(), TokenError);
});

test('status() never includes the token and reports the auth style', async () => {
  const server = await startMockServer((_call, res) => json(res, 200, { accessToken: 'visible-if-leaked', expiresIn: 3600 }));
  try {
    const service = createTokenService({ config: { ...baseConfig, tokenUrl: server.url } });
    await service.getToken();
    const status = service.status();
    assert.equal(status.hasToken, true);
    assert.equal(status.valid, true);
    assert.equal(status.tokenAuth, 'body');
    assert.ok(!JSON.stringify(status).includes('visible-if-leaked'));
  } finally {
    await server.close();
  }
});

test('parseTokenResponse handles alternative shapes and the fallback TTL', () => {
  assert.deepEqual(parseTokenResponse({ access_token: 'a', expires_in: 10 }, 99), { accessToken: 'a', ttlSeconds: 10 });
  assert.deepEqual(parseTokenResponse({ data: { accessToken: 'b' } }, 99), { accessToken: 'b', ttlSeconds: 99 });
  assert.throws(() => parseTokenResponse({}, 99), TokenError);
});
