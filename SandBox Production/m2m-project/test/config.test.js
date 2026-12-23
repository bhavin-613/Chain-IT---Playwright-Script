import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { redact } from '../src/logger.js';

const validEnv = {
  CHAINIT_TOKEN_AUTH: 'body',
  CHAINIT_ORG_ID: '11111111-2222-3333-4444-555555555555',
  CHAINIT_CLIENT_ID: 'id',
  CHAINIT_CLIENT_SECRET: 'secret',
  CHAINIT_TOKEN_URL: 'https://api.example.com/v1/auth/token',
  CHAINIT_API_BASE_URL: 'https://api.example.com/public-api/v1/',
  CHAINIT_SCOPES: 'file.upload.write, mint.transaction.write ,',
};

test('loadConfig parses scopes, trims base URL, applies defaults', () => {
  const config = loadConfig(validEnv);
  assert.deepEqual(config.scopes, ['file.upload.write', 'mint.transaction.write']);
  assert.equal(config.apiBaseUrl, 'https://api.example.com/public-api/v1');
  assert.equal(config.tokenAuth, 'body');
  assert.equal(config.port, 3000);
});

test('token auth style is required', () => {
  const env = { ...validEnv };
  delete env.CHAINIT_TOKEN_AUTH;
  assert.throws(() => loadConfig(env), /CHAINIT_TOKEN_AUTH is required/);
});

test('rejects an unknown token auth style', () => {
  assert.throws(() => loadConfig({ ...validEnv, CHAINIT_TOKEN_AUTH: 'oauth' }), /must be "body" or "basic"/);
});

test('lists every missing variable', () => {
  assert.throws(() => loadConfig({ CHAINIT_TOKEN_AUTH: 'body' }), (err) => {
    assert.match(err.message, /CHAINIT_ORG_ID/);
    assert.match(err.message, /CHAINIT_CLIENT_ID/);
    assert.match(err.message, /CHAINIT_TOKEN_URL/);
    return true;
  });
});

test('rejects an empty scope list', () => {
  assert.throws(() => loadConfig({ ...validEnv, CHAINIT_SCOPES: ' , ' }), /at least one scope/);
});

test('rejects a non-UUID org ID', () => {
  assert.throws(() => loadConfig({ ...validEnv, CHAINIT_ORG_ID: 'not-a-uuid' }), /must be a UUID/);
});

test('basic auth does not require an org ID', () => {
  const env = { ...validEnv, CHAINIT_TOKEN_AUTH: 'basic' };
  delete env.CHAINIT_ORG_ID;
  assert.equal(loadConfig(env).tokenAuth, 'basic');
});

test('rejects http URLs', () => {
  assert.throws(
    () => loadConfig({ ...validEnv, CHAINIT_API_BASE_URL: 'http://api.example.com/public-api/v1' }),
    /must use https/,
  );
});

test('rejects localhost URLs', () => {
  assert.throws(
    () => loadConfig({ ...validEnv, CHAINIT_TOKEN_URL: 'https://localhost:8443/v1/auth/token' }),
    /must not point at localhost/,
  );
});

test('redact masks sensitive keys, including nested ones', () => {
  const out = redact({
    clientSecret: 's3cret',
    headers: { Authorization: 'Bearer abc' },
    nested: { accessToken: 'tok', keep: 'visible' },
  });
  assert.equal(out.clientSecret, '[REDACTED]');
  assert.equal(out.headers.Authorization, '[REDACTED]');
  assert.equal(out.nested.accessToken, '[REDACTED]');
  assert.equal(out.nested.keep, 'visible');
});
