export const targets = {
  dev: {
    name: 'dev',
    appUrl: 'http://localhost:5175',
    apiUrl: 'http://127.0.0.1:8788',
    envFile: '.env.development',
    clientScript: 'dev:client:development',
    // The develop SDK ships the add-on screens: "My tasks" link, progress stepper, task routes.
    addonsSupported: true,
    authSupported: true,
  },
  // Sandbox platform inside the dev environment. Runs without add-ons, same as stage.
  sandbox: {
    name: 'sandbox',
    appUrl: 'http://localhost:5175',
    apiUrl: 'http://127.0.0.1:8788',
    envFile: '.env.sandbox',
    clientScript: 'dev:client:sandbox',
    addonsSupported: false,
    authSupported: true,
  },
  staging: {
    name: 'staging',
    appUrl: 'http://localhost:5175',
    apiUrl: 'http://127.0.0.1:8788',
    envFile: '.env.staging',
    clientScript: 'dev:client:staging',
    // Stage SDK 1.0.11-staging.0 ships the add-on screens, so "My tasks" and the stepper are expected.
    addonsSupported: true,
    authSupported: true,
  },
  production: {
    name: 'production',
    appUrl: 'http://localhost:5175',
    apiUrl: 'http://127.0.0.1:8788',
    envFile: '.env.production',
    clientScript: 'dev:client:production',
    addonsSupported: false,
    authSupported: false,
  },
}

export function resolveTarget(name) {
  const key = (name || 'dev').toLowerCase()
  const target = targets[key]
  if (!target) throw new Error(`Unknown TARGET "${name}". Use dev, sandbox, staging, or production.`)
  return target
}
