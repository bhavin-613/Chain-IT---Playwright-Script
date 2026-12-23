import dotenv from "dotenv";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
dotenv.config({ path: process.env.CHAIN_ENV_FILE || path.join(projectRoot, ".env") });
const app = express();
app.disable("x-powered-by");

const baseUrl = process.env.CHAINIT_API_BASE_URL?.replace(/\/$/, "");
if (!baseUrl) throw new Error("Missing CHAINIT_API_BASE_URL.");

async function readJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("ChainIT client-session endpoint returned a non-JSON response.");
  }
}

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    clientSessionConfigured: Boolean(process.env.HOSTED_AUTH_CLIENT_ID?.trim() && process.env.HOSTED_AUTH_CLIENT_SECRET?.trim()),
  });
});

// An OAuth client ID is required by the browser SDK, but it must match the
// client ID used to create the session. Supplying it from this one source
// avoids an accidental mismatch between two environment variables.
app.get("/api/hosted-auth/client-config", (_request, response) => {
  if (!process.env.HOSTED_AUTH_CLIENT_ID?.trim()) {
    return response.status(501).json({ message: "Hosted UI client ID has not been configured on the server." });
  }
  return response.json({ clientId: process.env.HOSTED_AUTH_CLIENT_ID });
});

app.post("/api/hosted-auth/client-session", async (_request, response) => {
  if (!process.env.HOSTED_AUTH_CLIENT_ID?.trim() || !process.env.HOSTED_AUTH_CLIENT_SECRET?.trim()) {
    return response.status(501).json({
      message: "Hosted UI client credentials have not been configured on the server.",
    });
  }

  try {
    const upstream = await fetch(`${baseUrl}/users/v1/hosted-auth/client-session`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: process.env.HOSTED_AUTH_CLIENT_ID,
        clientSecret: process.env.HOSTED_AUTH_CLIENT_SECRET,
      }),
    });
    const payload = await readJson(upstream);

    if (!upstream.ok) {
      return response.status(upstream.status).json({ message: payload?.message || "ChainIT could not create a Hosted UI session." });
    }

    const session = [payload, payload?.data, payload?.result].find(
      (candidate) => typeof candidate?.sessionId === "string" && typeof candidate?.sessionSignature === "string",
    );
    if (!session) {
      return response.status(502).json({ message: "ChainIT client-session response was missing sessionId or sessionSignature." });
    }

    // Return only the session values required by the SDK; the client secret never leaves this process.
    return response.status(201).json({ sessionId: session.sessionId, sessionSignature: session.sessionSignature });
  } catch (error) {
    return response.status(500).json({ message: error.message || "Could not create a Hosted UI client session." });
  }
});

// Optional, local-only response capture (CAPTURE_RESPONSES=1). It only reads a copy of each task/add-on
// response and writes a redacted JSON line to apps/_logs/captures; it never changes what the browser receives.
const captureEnabled = process.env.CAPTURE_RESPONSES === "1";
const captureFile = path.resolve(projectRoot, "..", "_logs", "captures", "hosted-ui-responses.jsonl");
const CAPTURE_PATH = /^\/(dev-portal\/|users\/v1\/hosted-auth\/)/;
const CAPTURE_SKIP = /client-session|app-config|centrifugal|\/oauth\//;
const SENSITIVE_KEY = /token|secret|signature|password|authorization|cookie|ssn|session/i;
const MAX_CAPTURE_BYTES = 200_000;

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, SENSITIVE_KEY.test(key) ? "[redacted]" : redact(item)]));
  }
  return value;
}

function writeCapture(request, statusCode, bodyText) {
  try {
    let body = bodyText;
    try { body = redact(JSON.parse(bodyText)); } catch { body = bodyText.slice(0, 2000); }
    fs.mkdirSync(path.dirname(captureFile), { recursive: true });
    const entry = { time: new Date().toISOString(), method: request.method, path: request.originalUrl.split("?")[0], status: statusCode, body };
    fs.appendFileSync(captureFile, `${JSON.stringify(entry)}\n`);
  } catch (error) {
    console.warn("Response capture failed:", error.message);
  }
}

const captureHandlers = captureEnabled
  ? {
      on: {
        // Ask for an uncompressed copy so the captured body is readable.
        proxyReq: (proxyReq, request) => {
          if (CAPTURE_PATH.test(request.originalUrl) && !CAPTURE_SKIP.test(request.originalUrl)) proxyReq.setHeader("accept-encoding", "identity");
        },
        proxyRes: (proxyRes, request) => {
          if (!CAPTURE_PATH.test(request.originalUrl) || CAPTURE_SKIP.test(request.originalUrl)) return;
          const chunks = [];
          let size = 0;
          proxyRes.on("data", (chunk) => {
            if (size < MAX_CAPTURE_BYTES) { chunks.push(chunk); size += chunk.length; }
          });
          proxyRes.on("end", () => writeCapture(request, proxyRes.statusCode, Buffer.concat(chunks).toString("utf8")));
        },
      },
    }
  : {};

const chainItProxy = createProxyMiddleware({
  target: baseUrl,
  changeOrigin: true,
  xfwd: true,
  pathRewrite: (_path, request) => request.originalUrl,
  ...captureHandlers,
});

// These routes are identified by the published SDK. The BFF never adds application credentials to them.
app.use(["/users", "/dev-portal", "/oauth"], chainItProxy);

const clientDist = path.join(projectRoot, "dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(clientDist));
  app.get("*", (_request, response) => response.sendFile(path.join(clientDist, "index.html")));
}

const port = Number(process.env.PORT || 8788);
const host = process.env.HOST || "127.0.0.1";
app.listen(port, host, () => console.log(`Hosted UI BFF listening on http://${host}:${port}`));
