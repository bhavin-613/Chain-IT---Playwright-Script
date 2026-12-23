// Production readiness check for the Hosted UI and M2M (Client App) test runs.
//
// Reads apps/<app>/.env.production and reports what is missing or wrong.
// Secret values are never printed: only "set" or "EMPTY" and their length.
// Exit code 1 means at least one blocking problem.
//
//   npm run prod:preflight

import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const apps = [
  {
    name: 'M2M application (Client App)',
    dir: path.join(root, 'apps', 'M2M application'),
    envFile: '.env.production',
    ports: [
      { port: 5173, role: 'client (test appUrl)' },
      { port: 8787, role: 'API (test apiUrl)' },
    ],
    secrets: ['CHAINIT_CLIENT_SECRET'],
    required: ['CHAINIT_BASE_URL', 'CHAINIT_ORG_ID', 'CHAINIT_CLIENT_ID', 'CHAINIT_CLIENT_SECRET', 'CHAINIT_SCOPES', 'CHAINIT_INVITED_BY', 'CHAINIT_HOSTED_UI_APP_ID'],
    uuid: ['CHAINIT_ORG_ID', 'CHAINIT_INVITED_BY', 'CHAINIT_HOSTED_UI_APP_ID'],
    apiUrlKey: 'CHAINIT_BASE_URL',
    extraChecks: () => [],
  },
  {
    name: 'Hosted UI',
    dir: path.join(root, 'apps', 'Hosted UI'),
    envFile: '.env.production',
    ports: [
      { port: 5175, role: 'client (test appUrl)' },
      { port: 8788, role: 'BFF API (test apiUrl)' },
    ],
    secrets: ['HOSTED_AUTH_CLIENT_SECRET'],
    required: ['CHAINIT_API_BASE_URL', 'HOSTED_AUTH_CLIENT_ID', 'HOSTED_AUTH_CLIENT_SECRET', 'VITE_HOSTED_AUTH_CLIENT_ID'],
    uuid: [],
    apiUrlKey: 'CHAINIT_API_BASE_URL',
    extraChecks: (env) => {
      const problems = []
      if (env.HOSTED_AUTH_CLIENT_ID && env.VITE_HOSTED_AUTH_CLIENT_ID && env.HOSTED_AUTH_CLIENT_ID !== env.VITE_HOSTED_AUTH_CLIENT_ID) {
        problems.push('VITE_HOSTED_AUTH_CLIENT_ID must match HOSTED_AUTH_CLIENT_ID.')
      }
      for (const key of ['VITE_EMBED_HOST_URL', 'VITE_WS_URL']) {
        if (env[key] && /develop|stage|staging|localhost/i.test(env[key])) problems.push(`${key} points at a non-production host.`)
      }
      return problems
    },
  },
]

function parseEnv(file) {
  const values = {}
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || !line.includes('=')) continue
    const index = line.indexOf('=')
    const key = line.slice(0, index).trim()
    let value = line.slice(index + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
    values[key] = value
  }
  return values
}

function isProductionUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !/develop|stage|staging|localhost|127\.0\.0\.1|\.dev\b/i.test(url.hostname)
  } catch {
    return false
  }
}

function portFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', () => resolve(false))
    server.once('listening', () => server.close(() => resolve(true)))
    server.listen(port)
  })
}

const failures = []
const warnings = []
const ok = (message) => console.log(`  [ok]   ${message}`)
const fail = (message) => {
  failures.push(message)
  console.log(`  [FAIL] ${message}`)
}
const warn = (message) => {
  warnings.push(message)
  console.log(`  [warn] ${message}`)
}

console.log('Production preflight for the Hosted UI and M2M test runs\n')

for (const app of apps) {
  console.log(`${app.name}`)
  const envPath = path.join(app.dir, app.envFile)
  if (!fs.existsSync(envPath)) {
    fail(`${app.envFile} is missing at ${envPath}.`)
    console.log('')
    continue
  }
  const env = parseEnv(envPath)

  for (const key of app.required) {
    const value = env[key]
    if (!value) {
      fail(`${key} is EMPTY in ${app.envFile}.`)
    } else if (app.secrets.includes(key)) {
      ok(`${key} is set (length ${value.length}, value hidden).`)
    } else {
      ok(`${key} is set.`)
    }
  }

  for (const key of app.uuid) {
    if (env[key] && !UUID.test(env[key])) fail(`${key} is not a UUID.`)
  }

  const apiUrl = env[app.apiUrlKey]
  if (apiUrl) {
    if (isProductionUrl(apiUrl)) ok(`${app.apiUrlKey} is the production host (${apiUrl}).`)
    else fail(`${app.apiUrlKey} is "${apiUrl}". It must be an https production URL, not a develop, stage, or local host.`)
  }

  for (const problem of app.extraChecks(env)) fail(problem)

  const modules = path.join(app.dir, 'node_modules')
  if (fs.existsSync(modules)) ok('node_modules is installed.')
  else fail(`node_modules is missing. Run npm install in ${app.dir}.`)

  for (const { port, role } of app.ports) {
    if (await portFree(port)) ok(`port ${port} is free (${role}).`)
    else fail(`port ${port} is already in use (${role}). Stop the dev server first, or the prod run will refuse to start.`)
  }
  console.log('')
}

console.log('Live invitation switches (optional)')
if (process.env.M2M_INVITE_EMAIL) {
  if (process.env.M2M_ALLOW_PROD_LIVE_INVITE === '1') {
    warn('M2M_INVITE_EMAIL and M2M_ALLOW_PROD_LIVE_INVITE=1 are set. The M2M suite will create one REAL production invitation for that address.')
  } else {
    ok('M2M_INVITE_EMAIL is set, but M2M_ALLOW_PROD_LIVE_INVITE is not. The real-invite test will be skipped in production.')
  }
} else {
  ok('No live M2M invitation is configured. The real-invite test will be skipped.')
}
if (process.env.HOSTED_TEST_INVITE_CODE) {
  warn('HOSTED_TEST_INVITE_CODE is set. The Hosted UI suite will open one real production invitation.')
} else {
  ok('No live Hosted UI invitation code is configured. That test will be skipped.')
}

console.log('')
if (failures.length) {
  console.log(`NOT READY: ${failures.length} blocking problem(s). Fix these before running the production suites.`)
  process.exitCode = 1
} else {
  console.log(`READY${warnings.length ? ` with ${warnings.length} warning(s)` : ''}. Run: npm run hosted:production and npm run m2m:production`)
}
