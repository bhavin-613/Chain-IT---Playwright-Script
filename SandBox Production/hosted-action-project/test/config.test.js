import test from 'node:test';
import assert from 'node:assert/strict';
import { loadServerConfig } from '../server/config.js';

const valid = {
  CHAINIT_HOSTED_ACTION_CLIENT_ID: 'action-client-id',
  CHAINIT_HOSTED_ACTION_CLIENT_SECRET: 'action-secret-value',
  CHAINIT_API_BASE_URL: 'https://api.example.com/',
  ALLOWED_ORIGINS: 'https://kyc.example.com, https://app.example.com',
};

test('loadServerConfig parses origins and trims the base URL', () => {
  const config = loadServerConfig(valid);
  assert.deepEqual(config.allowedOrigins, ['https://kyc.example.com', 'https://app.example.com']);
  assert.equal(config.apiBaseUrl, 'https://api.example.com');
  assert.equal(config.trustProxy, false);
});

test('lists every missing required variable', () => {
  assert.throws(() => loadServerConfig({}), (err) => {
    assert.match(err.message, /CHAINIT_HOSTED_ACTION_CLIENT_ID/);
    assert.match(err.message, /CHAINIT_HOSTED_ACTION_CLIENT_SECRET/);
    assert.match(err.message, /ALLOWED_ORIGINS/);
    return true;
  });
});

test('rejects an http API base URL', () => {
  assert.throws(
    () => loadServerConfig({ ...valid, CHAINIT_API_BASE_URL: 'http://api.example.com' }),
    /must use https/,
  );
});

test('rejects a localhost API base URL', () => {
  assert.throws(
    () => loadServerConfig({ ...valid, CHAINIT_API_BASE_URL: 'https://localhost:8443' }),
    /must not point at localhost/,
  );
});

test('rejects origins that carry a path or trailing slash', () => {
  assert.throws(
    () => loadServerConfig({ ...valid, ALLOWED_ORIGINS: 'https://kyc.example.com/a' }),
    /plain origins/,
  );
  assert.throws(
    () => loadServerConfig({ ...valid, ALLOWED_ORIGINS: 'https://kyc.example.com/' }),
    /plain origins/,
  );
});

test('rejects non-https origins, including localhost, by default', () => {
  assert.throws(
    () => loadServerConfig({ ...valid, ALLOWED_ORIGINS: 'http://kyc.example.com' }),
    /must use https/,
  );
  assert.throws(
    () => loadServerConfig({ ...valid, ALLOWED_ORIGINS: 'http://localhost:5175' }),
    /must use https/,
  );
});

test('accepts localhost origins only when ALLOW_LOCALHOST_ORIGINS=true', () => {
  const config = loadServerConfig({
    ...valid,
    ALLOWED_ORIGINS: 'http://localhost:5175',
    ALLOW_LOCALHOST_ORIGINS: 'true',
  });
  assert.deepEqual(config.allowedOrigins, ['http://localhost:5175']);
});

test('ALLOW_LOCALHOST_ORIGINS does not allow non-localhost http origins', () => {
  assert.throws(
    () => loadServerConfig({ ...valid, ALLOWED_ORIGINS: 'http://kyc.example.com', ALLOW_LOCALHOST_ORIGINS: 'true' }),
    /must use https/,
  );
});
