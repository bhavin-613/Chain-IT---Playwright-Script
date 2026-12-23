# TrustVerify M2M Project

Server-to-server integration using the OAuth 2.0 **client credentials** flow.
There is no end-user login here. For user login, use Hosted UI or IDP.

## How it works

1. Server sends `POST <token url>` with a JSON body `{ "orgId", "clientId", "clientSecret", "scopes": [...] }`. Verified against the dev token endpoint, which rejects Basic auth.
2. The token is cached and refreshed shortly before it expires.
3. Every API call sends `Authorization: Bearer <token>`. On a `401` the client gets a new token and retries once.

M2M tokens have no user context (`sub`), so they cannot call the UserInfo API.

## Setup

```bash
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# fill in CHAINIT_CLIENT_ID and CHAINIT_CLIENT_SECRET
npm run smoke            # live check: fetches a token, prints a safe summary
npm start
```

Create the M2M application in the Developer Portal first and grant it the scopes you list in `CHAINIT_SCOPES`.
Only `scopes` is configurable for M2M (no branding, callback URL, or token settings).

## Endpoints (local)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness check |
| GET | `/token-status` | Whether a token is cached and when it expires (never the token) |
| POST | `/kyc/invite` | Calls the verification API `POST /kyc/invite`. Body: `email` (required), `firstName`, `lastName`, `phone`, `invitedBy` |

## Tests

```bash
npm test
```

Tests use a mock API server, so no real credentials are needed. They cover: Basic auth and scope body,
caching and refresh, concurrent requests, bad credentials, no secret leakage, 401 retry-once, 403 handling,
and input validation.

## Open items to confirm against your sandbox

- **Token URL:** the M2M docs page shows `https://develop-api.chainit.dev/v1/auth/token`; another docs page shows
  `https://api.chainit.online/oauth/token` (form body with `grant_type=client_credentials`). Set `CHAINIT_TOKEN_URL`
  to whichever your environment uses. If it is the form-style endpoint, `src/tokenService.js` `requestToken()` needs a small change.
- **Token lifetime:** docs say 24 hours in one place and `expires_in: 3600` in another. The service reads the expiry from the
  response and only falls back to `CHAINIT_TOKEN_FALLBACK_TTL_SECONDS` if it is missing.
- **Response field names** (`accessToken` vs `access_token`) are both accepted.
- **Manual check:** call the UserInfo API with an M2M token and confirm it is rejected (needs a live endpoint).
- **Scopes:** set `CHAINIT_SCOPES` to the scopes granted to your M2M app. File upload is out of scope for this project.

## Security

- Never commit `.env`. Never send the client secret or token to a browser or mobile app.
- Logs mask any key containing `secret`, `token`, `authorization`, `password`, or `cookie`.
