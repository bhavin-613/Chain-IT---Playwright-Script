# ChainIT Client App

React/Vite frontend with an Express server for the ChainIT KYC configuration and invitation APIs.

## Flow

1. The browser loads available KYC configurations through `GET /api/kyc/configurations`.
2. The Express server generates an access token with `POST /public-api/v1/auth/token` and calls `GET /public-api/v1/kyc/configuration` using the bearer token.
3. A customer enters their name, email, and mobile number, then reviews them.
4. Only after the user presses **Send invitation** does the server call `POST /public-api/v1/kyc/invite`.

The server keeps the client secret and access token out of the browser. The provided reference integration documents `hostedUIAppId`; it is sent only when `CHAINIT_HOSTED_UI_APP_ID` is configured.

The current public invite schema does not document a configuration-ID property. The UI therefore presents configuration availability but does not manufacture a configuration field in the invitation request.

## Run

```powershell
npm install
npm run dev
```

- App: http://localhost:5173
- API: http://127.0.0.1:8787

Build the client with `npm run build`; run the production server with `npm start` after setting `NODE_ENV=production`.
