import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'
import { baseConfig } from '../common/config.js'
import { resolveTarget } from './support/environments.js'

const projectDir = path.dirname(fileURLToPath(import.meta.url))
const appDir = path.resolve(projectDir, '..', 'apps', 'M2M application')
const target = resolveTarget(process.env.TARGET || 'dev')

// Production must never attach to a dev server already on the same port, since that server
// would be using development credentials. Other targets keep reusing a running server.
const sharedServer = {
  cwd: appDir,
  reuseExistingServer: target.name !== 'production',
  timeout: 120000,
}

export default defineConfig({
  ...baseConfig({ projectDir, targetName: target.name, baseURL: target.appUrl }),
  webServer: [
    { ...sharedServer, command: `set "CHAIN_ENV_FILE=${target.envFile}"&& node server/index.mjs`, url: `${target.apiUrl}/api/health` },
    { ...sharedServer, command: `npm run ${target.clientScript}`, url: target.appUrl },
  ],
})
