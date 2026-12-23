import test from 'node:test';
import assert from 'node:assert/strict';
import { createTokenService } from '../src/tokenService.js';
import { createClient, ApiError } from '../src/chainitClient.js';
import { baseConfig, startMockServer, json } from './helpers.js';

async function setup({ tokenHandler, apiHandler }) {
  const tokenServer = await startMockServer(tokenHandler);
  const apiServer = await startMockServer(apiHandler);
  const config = { ...baseConfig, tokenUrl: tokenServer.url, apiBaseUrl: `${apiServer.url}/public-api/v1` };
  const tokenService = createTokenService({ config });
  const client = createClient({ config, tokenService });
  return {
    client,
    tokenServer,
    apiServer,
    close: async () => {
      await tokenServer.close();
      await apiServer.close();
    },
  };
}

const issueNumberedTokens = (_call, res, n) => json(res, 200, { accessToken: `tok-${n}`, expiresIn: 3600 });

test('sends the bearer token on API calls', async () => {
  const ctx = await setup({
    tokenHandler: issueNumberedTokens,
    apiHandler: (_call, res) => json(res, 200, { id: 'invite-1' }),
  });
  try {
    const result = await ctx.client.createKycInvite({
      email: 'john.doe@example.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+48123456789',
      invitedBy: 'user-1',
    });
    assert.deepEqual(result, { id: 'invite-1' });

    const call = ctx.apiServer.calls[0];
    assert.equal(call.method, 'POST');
    assert.equal(call.url, '/public-api/v1/kyc/invite');
    assert.equal(call.headers.authorization, 'Bearer tok-1');
    assert.equal(JSON.parse(call.bodyText).email, 'john.doe@example.com');
  } finally {
    await ctx.close();
  }
});

test('on 401 it fetches a fresh token and retries once', async () => {
  const ctx = await setup({
    tokenHandler: issueNumberedTokens,
    apiHandler: (call, res) => {
      if (call.headers.authorization === 'Bearer tok-1') return json(res, 401, { message: 'expired' });
      return json(res, 200, { ok: true });
    },
  });
  try {
    const result = await ctx.client.request('GET', '/anything');
    assert.deepEqual(result, { ok: true });
    assert.equal(ctx.tokenServer.calls.length, 2);
    assert.equal(ctx.apiServer.calls.length, 2);
    assert.equal(ctx.apiServer.calls[1].headers.authorization, 'Bearer tok-2');
  } finally {
    await ctx.close();
  }
});

test('a second 401 is surfaced as ApiError (no infinite retry)', async () => {
  const ctx = await setup({
    tokenHandler: issueNumberedTokens,
    apiHandler: (_call, res) => json(res, 401, { message: 'missing scope' }),
  });
  try {
    await assert.rejects(ctx.client.request('GET', '/anything'), (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 401);
      return true;
    });
    assert.equal(ctx.apiServer.calls.length, 2);
  } finally {
    await ctx.close();
  }
});

test('403 (insufficient scope) is not retried and carries the response body', async () => {
  const ctx = await setup({
    tokenHandler: issueNumberedTokens,
    apiHandler: (_call, res) => json(res, 403, { message: 'forbidden' }),
  });
  try {
    await assert.rejects(ctx.client.request('GET', '/anything'), (err) => {
      assert.equal(err.status, 403);
      assert.deepEqual(err.body, { message: 'forbidden' });
      return true;
    });
    assert.equal(ctx.apiServer.calls.length, 1);
    assert.equal(ctx.tokenServer.calls.length, 1);
  } finally {
    await ctx.close();
  }
});

test('query parameters are encoded onto the URL', async () => {
  const ctx = await setup({
    tokenHandler: issueNumberedTokens,
    apiHandler: (_call, res) => json(res, 200, {}),
  });
  try {
    await ctx.client.request('GET', '/kyc/invites', { query: { page: 2, status: 'pending approval', skip: undefined } });
    assert.equal(ctx.apiServer.calls[0].url, '/public-api/v1/kyc/invites?page=2&status=pending+approval');
  } finally {
    await ctx.close();
  }
});
