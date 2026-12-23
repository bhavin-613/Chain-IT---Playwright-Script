export class ApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

// Small client for verification public APIs. Attaches the M2M bearer token and,
// if the API answers 401, fetches a fresh token and retries exactly once.
export function createClient({ config, tokenService, fetchImpl = fetch }) {
  async function send(method, path, { body, query } = {}, token) {
    const url = new URL(`${config.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` };
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const response = await fetchImpl(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let parsed;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = text;
    }
    return { response, parsed };
  }

  async function request(method, path, options = {}) {
    let token = await tokenService.getToken();
    let { response, parsed } = await send(method, path, options, token);

    if (response.status === 401) {
      token = await tokenService.getToken({ forceRefresh: true });
      ({ response, parsed } = await send(method, path, options, token));
    }

    if (!response.ok) {
      throw new ApiError(`Verification API ${method} ${path} failed with status ${response.status}`, {
        status: response.status,
        body: parsed,
      });
    }
    return parsed;
  }

  return {
    request,

    // POST /kyc/invite - field names taken from the docs sample.
    // See the generated API reference for required fields and configuration options.
    // hostedUIAppId (optional): Hosted Action app ID so the invite link opens your Action page.
    createKycInvite({ email, firstName, lastName, phone, invitedBy, hostedUIAppId }) {
      return request('POST', '/kyc/invite', {
        body: { email, firstName, lastName, phone, invitedBy, hostedUIAppId },
      });
    },
  };
}
