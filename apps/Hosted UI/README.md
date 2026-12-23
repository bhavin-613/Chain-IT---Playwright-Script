# ChainIT Hosted UI App

React/Vite application with an Express backend-for-frontend. Vite selects the
matching ChainIT SDK for each environment:

- Development: `@chainit-inc/hosted-ui@1.0.3-dev.2`
- Stage: `@chainit-inc/hosted-ui@1.0.11-staging.1` (installed as the `@chainit-inc/hosted-ui-stage` alias)

## Flow

- Open `/` for ChainIT sign-in through `InitiateAuthFlow`.
- Open `/?code=<short-code>` or `/a/?code=<short-code>` for an invitation. `HostedInvite` signs the customer in when required, then continues the KYC invitation.

The browser receives only `VITE_HOSTED_AUTH_CLIENT_ID`. The application client secret and package token stay in `.env` and are ignored by Git.

## Client-session safety gate

The supplied reference README identifies `POST /users/v1/hosted-auth/client-session`, but does not document its credential request schema. This project deliberately does **not** guess it.

Before sign-in can work, set the server-only templates in `.env` using ChainIT’s confirmed contract:

```env
HOSTED_AUTH_CLIENT_SESSION_BODY_TEMPLATE={"replace":"with confirmed request JSON"}
HOSTED_AUTH_CLIENT_SESSION_HEADERS_TEMPLATE={"replace":"with confirmed request headers, if needed"}
```

`${NAME}` values inside either template resolve from the server environment. For example, use `${HOSTED_AUTH_CLIENT_SECRET}` only when ChainIT’s own contract explicitly calls for it. The BFF forwards the upstream JSON unchanged; the SDK requires `sessionId` and `sessionSignature`.

The BFF also transparently proxies the SDK’s documented `/users`, `/dev-portal`, and `/oauth` routes to `CHAINIT_API_BASE_URL`; it never adds client-secret credentials to those browser-driven calls.

## Run

```powershell
npm install
npm run dev              # Development
npm run dev:staging      # Stage
```

- App: http://localhost:5174
- BFF: http://127.0.0.1:8788

For a public test origin, add the actual deployed or tunneled browser origin to the Hosted UI application’s URL whitelist in the ChainIT Developer Portal.
