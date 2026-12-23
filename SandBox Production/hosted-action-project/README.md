# TrustVerify Hosted Action Project

A branded invitation landing page. A user opens a short link (`/kyc/invite?code=...`),
signs in or creates an account if needed, and accepts the invitation through `HostedInvite`.

Hosted Auth (login portal) is **not** part of this project.

## Structure

- `server/` - small backend that creates the Hosted UI session with the client secret (never sent to the browser).
- `src/` - React app. `KycInvitePage` reads `?code=` and renders `HostedInvite` inside `HostedUiProvider`.
- `test/` - server tests with a mocked API.

## Setup

```bash
npm install
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
```

Fill in `.env`:

- `CHAINIT_HOSTED_ACTION_CLIENT_ID` and `VITE_CHAINIT_HOSTED_ACTION_CLIENT_ID` (same value)
- `CHAINIT_HOSTED_ACTION_CLIENT_SECRET` (server only)
- `CHAINIT_API_BASE_URL` (default `https://develop-api.chainit.dev`, confirm for your environment)

Run:

```bash
npm run server   # terminal 1: session BFF on port 3001
npm run dev      # terminal 2: frontend on port 5173
npm test
npm run build
```

## Developer Portal setup (Hosted Action app)

1. Create the application with type **Hosted Action** (`HOSTED_ACTION`). This cannot be changed later.
2. Set **Action page URL** to a public **HTTPS** URL that serves `/kyc/invite`.
   - Localhost is **not** accepted. For local testing, expose port 5173 with a tunnel (for example ngrok or cloudflared) and use the tunnel's HTTPS URL.
3. Add every origin that will host the page to the **URL whitelist (CORS)**: production, staging, and the tunnel URL.
4. Configure branding in the portal. The client ID stays the same when branding changes.
5. Do not reuse the client ID from a Hosted Auth app. The SDK checks `hostedUiType` and will reject the wrong app type.

## Behaviour to know

- For Hosted Action, the sign-in step hides "Sign up" and creates accounts automatically when needed (`authAction: "auto"`).
- Access rules come from the Hosted Action app and the deeplink resolve. Do not render or log the resolved deeplink payload.
- The SDK calls `GET /dev-portal/v1/hosted-auth/deeplinks/{code}` by default. You only need the optional `action` config hooks if your own backend owns that step.

## Open items to confirm

- The session route in the docs is shown for Hosted Auth (`/users/v1/hosted-auth/client-session`). The Hosted Action guide says it uses the same session backend, but confirm the route with a live call.
- `CHAINIT_API_BASE_URL` for your environment: the docs show both `develop-api.chainit.dev` and `api.chainit.online`.
- You need a real invitation `code` (from the invitation email) to test the full flow.
