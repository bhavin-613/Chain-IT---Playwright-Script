import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
dotenv.config({ path: process.env.CHAIN_ENV_FILE || path.join(projectRoot, ".env") });

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));

const requiredEnvironment = [
  "CHAINIT_BASE_URL",
  "CHAINIT_ORG_ID",
  "CHAINIT_CLIENT_ID",
  "CHAINIT_CLIENT_SECRET",
  "CHAINIT_SCOPES",
  "CHAINIT_INVITED_BY",
];

function environmentProblem() {
  const missing = requiredEnvironment.filter((name) => !process.env[name]?.trim());
  return missing.length ? `Missing server configuration: ${missing.join(", ")}.` : null;
}

function chainItBaseUrl() {
  return process.env.CHAINIT_BASE_URL.replace(/\/$/, "");
}

// Logs each ChainIT call as method, URL and status. Headers and bodies are never logged, so secrets stay out.
async function chainItFetch(url, init) {
  const response = await fetch(url, init);
  console.log(`[chainit] ${init?.method || "GET"} ${url} -> ${response.status}`);
  return response;
}

function configuredScopes() {
  return process.env.CHAINIT_SCOPES.split(",")
    .map((scope) => scope.trim())
    .filter(Boolean);
}

const payers = new Set(["invitee", "inviter", "self"]);
// Development currently accepts a different metadata shape for each addon.
// Types omitted here are sent as an addon type only.
const addonRules = {
  BANK_STATEMENTS: {
    durations: ["lastMonth", "pastTwoMonths", "pastSixMonths"],
    reason: false,
  },
  CRIMINAL_BACKGROUND_CHECK: {
    durations: ["allTime", "lastFiveYears", "lastSevenYears", "lastTenYears", "custom"],
    reason: true,
  },
  BANK_ACCOUNT_VERIFICATION: { durations: null, reason: false },
  TAX_TRANSCRIPT: { durations: null, reason: false },
  SSN_VERIFICATION: { durations: null, reason: false },
  PEP_CHECK: { durations: null, reason: false },
};

function optionalText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function invitationFromRequest(body) {
  const email = optionalText(body.email);
  const firstName = optionalText(body.firstName);
  const lastName = optionalText(body.lastName);
  const phone = optionalText(body.phone);
  const missing = Object.entries({ email, firstName, lastName, phone })
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length) return { error: `Required fields: ${missing.join(", ")}.` };
  if (!/^\d{10}$/.test(phone)) return { error: "Mobile number must contain exactly 10 digits." };

  const invitation = {
    email,
    firstName,
    lastName,
    phone,
    invitedBy: process.env.CHAINIT_INVITED_BY,
  };

  const message = optionalText(body.message);
  if (message) invitation.message = message;

  const payer = optionalText(body.payer);
  if (payer) {
    if (!payers.has(payer)) return { error: "Payer must be invitee, inviter, or self." };
    invitation.payer = payer;
  }

  const startDate = optionalText(body.startDate);
  if (startDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return { error: "Start date must use YYYY-MM-DD." };
    invitation.startDate = `${startDate}T00:00:00.000Z`;
  }

  const omitted = [];
  if (Array.isArray(body.addons) && body.addons.length) {
    const addons = [];
    for (const addon of body.addons) {
      const addonType = optionalText(addon?.addonType);
      const rule = addonRules[addonType];
      if (!rule) return { error: "Addon type is not one of the documented KYC addon types." };
      const duration = optionalText(addon?.metadata?.duration);
      const reasonForRequest = optionalText(addon?.metadata?.reasonForRequest);
      if (!rule.durations) {
        if (duration || reasonForRequest) omitted.push(`${addonType} does not accept addon metadata, so only the addon type was sent.`);
        addons.push({ addonType });
        continue;
      }
      if (!rule.durations.includes(duration)) {
        return { error: `${addonType} duration must be one of: ${rule.durations.join(", ")}.` };
      }
      const metadata = { duration };
      if (duration === "custom" && addon?.metadata?.customDuration !== "" && addon?.metadata?.customDuration != null) {
        const customDuration = Number(addon.metadata.customDuration);
        if (!Number.isInteger(customDuration) || customDuration < 0) {
          return { error: "A custom addon duration must be a whole number of months." };
        }
        metadata.customDuration = customDuration;
      }
      if (reasonForRequest && rule.reason) metadata.reasonForRequest = reasonForRequest;
      if (reasonForRequest && !rule.reason) omitted.push(`${addonType} does not support reasonForRequest, so the reason was not sent.`);
      addons.push({ addonType, metadata });
    }
    invitation.addons = addons;
  }

  if (process.env.CHAINIT_HOSTED_UI_APP_ID?.trim()) {
    invitation.hostedUIAppId = process.env.CHAINIT_HOSTED_UI_APP_ID.trim();
  }

  return { invitation, omitted };
}

function comparableInvite(invite) {
  return {
    email: invite?.email ?? null,
    firstName: invite?.firstName ?? null,
    lastName: invite?.lastName ?? null,
    phone: invite?.phone ?? null,
  };
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("ChainIT returned a non-JSON response.");
  }
}

function errorMessage(payload, fallback) {
  const detailed = Array.isArray(payload?.errors)
    ? payload.errors.find((item) => typeof item?.message === "string")?.message
    : null;
  if (detailed) return detailed;
  return typeof payload?.message === "string" ? payload.message : fallback;
}

async function getAccessToken() {
  const problem = environmentProblem();
  if (problem) throw new Error(problem);

  const response = await chainItFetch(`${chainItBaseUrl()}/public-api/v1/auth/token`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${process.env.CHAINIT_CLIENT_ID}:${process.env.CHAINIT_CLIENT_SECRET}`).toString("base64")}`,
    },
    body: JSON.stringify({
      orgId: process.env.CHAINIT_ORG_ID,
      clientId: process.env.CHAINIT_CLIENT_ID,
      clientSecret: process.env.CHAINIT_CLIENT_SECRET,
      scopes: configuredScopes(),
    }),
  });

  const payload = await readJson(response);
  if (!response.ok) {
    const error = new Error(errorMessage(payload, "ChainIT could not generate an access token."));
    error.status = response.status;
    throw error;
  }

  const accessToken = payload?.data?.access_token;
  if (typeof accessToken !== "string" || !accessToken) {
    throw new Error("ChainIT token response did not include data.access_token.");
  }
  return accessToken;
}

app.get("/api/health", (_request, response) => {
  const problem = environmentProblem();
  response.json({
    ok: true,
    configured: !problem,
    apiHost: problem ? null : new URL(chainItBaseUrl()).host,
  });
});

app.post("/api/kyc/invite", async (request, response) => {
  console.log(`[m2m] POST /api/kyc/invite received from browser (${request.ip})`);
  const built = invitationFromRequest(request.body || {});
  if (built.error) return response.status(400).json({ message: built.error });

  try {
    const token = await getAccessToken();
    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
    const upstream = await chainItFetch(`${chainItBaseUrl()}/public-api/v1/kyc/invite`, {
      method: "POST",
      headers,
      body: JSON.stringify(built.invitation),
    });
    const payload = await readJson(upstream);

    if (!upstream.ok) {
      return response.status(upstream.status).json({ message: errorMessage(payload, "ChainIT could not create the invitation.") });
    }

    const created = payload?.data ?? payload;
    let stored = null;
    let verificationError = null;
    if (created?.id) {
      const details = await chainItFetch(`${chainItBaseUrl()}/public-api/v1/kyc/invite/${created.id}`, { headers });
      const detailsPayload = await readJson(details);
      if (details.ok) stored = comparableInvite(detailsPayload?.data ?? detailsPayload);
      else verificationError = errorMessage(detailsPayload, "ChainIT created the invite but did not return it for verification.");
    }

    const sent = comparableInvite(built.invitation);
    const fieldCheck = Object.keys(sent).map((field) => ({
      field,
      sent: sent[field],
      stored: stored ? stored[field] : null,
      matches: stored ? stored[field] === sent[field] : false,
    }));

    return response.status(upstream.status).json({
      invite: {
        id: created?.id,
        status: created?.status,
        inviteCode: created?.inviteCode,
        ...sent,
      },
      fieldCheck,
      addonsSent: built.invitation.addons || [],
      omitted: built.omitted,
      verificationError,
    });
  } catch (error) {
    return response.status(error.status || 500).json({ message: error.message || "ChainIT could not create the invitation." });
  }
});

const clientDist = path.join(projectRoot, "dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(clientDist));
  app.get("*", (_request, response) => response.sendFile(path.join(clientDist, "index.html")));
}

const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || "127.0.0.1";
app.listen(port, host, () => console.log(`Client App API listening on http://${host}:${port}`));
