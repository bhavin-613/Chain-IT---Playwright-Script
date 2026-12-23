const SDK_REQUEST_TOKEN_KEY = "hosted-auth:hostedAuthRequestToken";
const LAST_CLIENT_ID_KEY = "chainit-hosted-ui:client-id";

// The SDK reuses its stored request token across reloads; a token minted for a
// different Hosted UI client makes app-config fail with "Session mismatch".
function discardRequestTokenFromOtherClient(clientId) {
  try {
    if (localStorage.getItem(LAST_CLIENT_ID_KEY) === clientId) return;
    localStorage.removeItem(SDK_REQUEST_TOKEN_KEY);
    localStorage.setItem(LAST_CLIENT_ID_KEY, clientId);
  } catch {
    /* storage unavailable */
  }
}

export async function loadClientId() {
  const response = await fetch("/api/hosted-auth/client-config", { headers: { Accept: "application/json" } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || typeof body.clientId !== "string") {
    throw new Error(body.message || "Unable to load Hosted UI configuration.");
  }
  discardRequestTokenFromOtherClient(body.clientId);
  return body.clientId;
}

export async function getSession() {
  const response = await fetch("/api/hosted-auth/client-session", {
    method: "POST",
    headers: { Accept: "application/json" },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body.message || `Session request failed (${response.status})`;
    throw new Error(response.status === 401 || response.status === 403
      ? `${message} — check the Hosted UI client id/secret in the Developer Portal.`
      : message);
  }
  if (typeof body.sessionId !== "string" || typeof body.sessionSignature !== "string") {
    throw new Error("The client-session response must contain sessionId and sessionSignature.");
  }
  return body;
}
