export const targets = {
  dev: {
    name: 'dev',
    appUrl: 'http://localhost:5173',
    apiUrl: 'http://127.0.0.1:8787',
    envFile: '.env.development',
    clientScript: 'dev:client:development',
  },
  staging: {
    name: 'staging',
    appUrl: 'http://localhost:5173',
    apiUrl: 'http://127.0.0.1:8787',
    envFile: '.env.staging',
    clientScript: 'dev:client:staging',
  },
  // Sandbox platform inside the dev environment, with its own app credentials.
  sandbox: {
    name: 'sandbox',
    appUrl: 'http://localhost:5173',
    apiUrl: 'http://127.0.0.1:8787',
    envFile: '.env.sandbox',
    clientScript: 'dev:client:sandbox',
  },
  production: {
    name: 'production',
    appUrl: 'http://localhost:5173',
    apiUrl: 'http://127.0.0.1:8787',
    envFile: '.env.production',
    clientScript: 'dev:client:production',
  },
}

export function resolveTarget(name) {
  const key = (name || 'dev').toLowerCase()
  const target = targets[key]
  if (!target) throw new Error(`Unknown TARGET "${name}". Use dev, sandbox, staging, or production.`)
  return target
}
