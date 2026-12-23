# QA update — ChainIT Client App and Hosted UI

Date: 16 October 2026  
Status: Development is ready for invitation-payload testing. The full KYC journey is not complete.

## Applications

| App | Folder | Development URL | API |
|---|---|---|---|
| Project 1 — KYC Client App | `D:\Chain IT\Project 1` | http://localhost:5173 | http://127.0.0.1:8787 |
| Project 2 — Hosted UI | `D:\Chain IT\Project 2` | http://localhost:5174 | http://127.0.0.1:8788 |

Development command for both apps: `npm run dev`  
Staging command for both apps: `npm run dev:staging`

`npm run dev` loads `.env.development`. `npm run dev:staging` loads `.env.staging`. The servers read those files only at startup, so an env edit requires a restart.

Current development API host for both apps: `https://develop-api.chainit.online`.

## What this work covers

1. Find the Hosted UI `Origin is not allowed` failure before changing code.
2. Confirm Stage Client App authentication.
3. Load the new Stage and Development application credentials.
4. Send the extra documented KYC invite fields from Project 1.
5. Keep the Hosted UI invite link pointed at the configured Hosted UI app.
6. Stop the Development API from rejecting bank-statement invites because of an unsupported addon reason.

## Project 1 — Client App

The customer form collects first name, last name, email, and a 10-digit mobile number. After review, the server calls ChainIT.

The invite request now also sends, when the user enters them:

- `message`
- `payer` (`invitee`, `inviter`, or `self`)
- `startDate` (`YYYY-MM-DD`, sent as midnight UTC)
- `invitedBy` from `CHAINIT_INVITED_BY`
- `hostedUIAppId` from `CHAINIT_HOSTED_UI_APP_ID`
- one addon, shaped to what Development actually accepts

After ChainIT accepts the invite, the server reads `GET /public-api/v1/kyc/invite/{id}` and compares the stored email, first name, last name, and phone with what was sent.

Addon behavior was checked against Development without creating an invite. Email was omitted so ChainIT stopped at validation.

| Addon | What Development accepts |
|---|---|
| Bank statements | Duration only: last month, past two months, or past six months. A reason is rejected. |
| Criminal background check | Duration: all time, last five, seven, or ten years, or custom. A reason is accepted. |
| Bank account verification, tax transcript, SSN verification, PEP check | Addon type only. Metadata is rejected. |

The form hides the reason field for bank statements. If an older page still sends a reason, the server leaves it out and reports that it was not sent. Message, payer, start date, the accepted addon fields, and the Hosted UI app id are still sent.

Files changed: `server/index.mjs`, `src/App.jsx`, `src/styles.css`.

## Project 2 — Hosted UI

No Hosted UI application code was changed for the addon work. The existing app already does this:

- The browser asks the local server for a client session. The client secret stays on the server.
- The installed SDK is `@chainit-inc/hosted-ui@1.0.3-dev.1`.
- The SDK sets `x-origin` from the page origin. ChainIT checks that header, not the browser `Origin` header.
- API calls stay on `http://localhost:5174` and the local server proxies `/users`, `/dev-portal`, and `/oauth` to the configured ChainIT host.
- A local package patch clears the SDK’s baked-in Development API base URL so those calls can be proxied. The ID-scan host and websocket URL inside the package are still Development URLs.

The Hosted UI app id is sent by Project 1 on the invite. It is not part of the addon metadata. An addon validation error does not change the Hosted UI session or `app-config` request.

## Defects and results

| Item | Result |
|---|---|
| Hosted UI `401` / `Origin is not allowed` on Stage `app-config` | Cause verified. Stage rejected `x-origin: http://localhost:5174`. Development allowed that exact origin. `http://127.0.0.1:5174` is rejected. The client session itself succeeded, so this was not a bad client secret. |
| Stage Client App token | Passed with the Stage credentials then in `.env.staging`. `POST /public-api/v1/auth/token` returned `201`. |
| Stage KYC configuration list | Passed as a request. The list was empty (`totalCount: 0`). |
| New Stage credentials | Already present in both `.env.staging` files. Token, Hosted UI session, and `app-config` for `http://localhost:5174` returned success. `app-config` returned the default Hosted Auth branding and did not include an app id. |
| Old Development organization | Failed. `develop-api` returned organization `fc1ef4a4-a37b-4c47-93d0-c13e7f963f9e` not found. |
| New Development credentials | Passed. Token `201`. KYC configuration list `200` with 3 configurations. Hosted UI session `201`. `app-config` for `http://localhost:5174` succeeded. Branding was still the default Hosted Auth config and did not echo the app id. |
| Bank statements plus a reason | Failed on Development, as expected from the API: `'BANK_STATEMENTS' does not support reasonForRequest`. Message, payer, start date, and `lastMonth` were not the failing fields. The app now omits the unsupported reason. |

## Verified in the browser

- Project 1 form and confirmation screen, including message, payer, start date, and addon.
- Project 2 at `http://localhost:5174` rendered Hosted UI sign-in. On the old Stage app this stopped on `Origin is not allowed`. After the new Stage credentials, `app-config` succeeded from a direct call. A full sign-in was not completed.
- Bank-statements form now offers only last month, past two months, and past six months, and it does not show a reason field.

## Not verified

Do not mark the integration passed until these are exercised:

- A successful Development invitation email, including message, payer, start date, addon, and Hosted UI app id.
- The read-back comparison after that real invite.
- Opening the invitation link in Project 2 without an origin error.
- Customer sign-in.
- KYC verification and the final result.
- That ChainIT stored the message, payer, start date, or addon. Get Invite Details returns name, email, and phone only.
- ID scan and websocket behavior on a non-Development environment. Those SDK URLs are still Development URLs.
- Staging end to end. Staging was not the active test environment after Development credentials were loaded.

## QA steps for Development

1. Start Project 1 and Project 2 with `npm run dev`.
2. Open http://localhost:5173, not `127.0.0.1`.
3. Enter a real test inbox, a 10-digit mobile number, a message, payer, and start date.
4. Choose Bank statements and Last month. Confirm the reason field is absent.
5. Send the invitation. Expect a created invite and a field check for email, first name, last name, and phone.
6. Open the invitation email and confirm it lands on http://localhost:5174 with the invite code.
7. Open http://localhost:5174 directly and confirm sign-in loads without `Origin is not allowed`.
8. Repeat with Criminal background check if a reason needs to be included. Use All time, or last five, seven, or ten years.
9. Repeat with PEP check and confirm the request contains the addon type and does not contain addon metadata.

Use `localhost` for the Hosted UI. `127.0.0.1` is a different origin and Development rejects it.
