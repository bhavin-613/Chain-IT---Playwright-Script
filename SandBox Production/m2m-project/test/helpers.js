import http from 'node:http';

export const baseConfig = {
  production: false,
  tokenAuth: 'body',
  orgId: '11111111-2222-3333-4444-555555555555',
  clientId: 'test-client-id',
  clientSecret: 'super-secret-value',
  tokenUrl: 'http://placeholder/token',
  apiBaseUrl: 'http://placeholder/api',
  scopes: ['file.upload.write', 'mint.transaction.write'],
  port: 0,
  tokenFallbackTtlSeconds: 86400,
  tokenRefreshSkewSeconds: 60,
};

// A tiny fake API server. `handler(call, res, n)` decides each response.
export async function startMockServer(handler) {
  const calls = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const bodyText = Buffer.concat(chunks).toString('utf8');
      const call = { method: req.method, url: req.url, headers: req.headers, bodyText };
      calls.push(call);
      handler(call, res, calls.length);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    calls,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}
