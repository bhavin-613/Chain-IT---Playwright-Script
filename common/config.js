import { defineConfig } from '@playwright/test'
import path from 'node:path'

const MINUTE = 60 * 1000

/**
 * Shared Playwright settings that mirror the Cypress projects:
 * headed Chrome, 1280x720, one worker, no retries, screenshots on failure.
 * QR-scan logins and live scans need long test timeouts.
 */
export function baseConfig({ projectDir, targetName, testTimeoutMinutes = 30, baseURL } = {}) {
  const outDir = targetName ? path.join('test-results', targetName) : 'test-results'
  return defineConfig({
    testDir: path.join(projectDir, 'tests'),
    outputDir: path.join(projectDir, outDir),
    timeout: testTimeoutMinutes * MINUTE,
    expect: { timeout: 10000 },
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: [
      ['list'],
      ['html', { outputFolder: path.join(projectDir, 'playwright-report'), open: 'never' }],
    ],
    use: {
      baseURL,
      channel: 'chrome',
      headless: false,
      viewport: null,
      permissions: ['geolocation', 'camera'],
      geolocation: { latitude: 23.0225, longitude: 72.5714 },
      actionTimeout: 20000,
      navigationTimeout: 60000,
      screenshot: 'only-on-failure',
      trace: 'retain-on-failure',
      video: 'off',
      bypassCSP: true,
      launchOptions: { args: ['--disable-popup-blocking', '--start-maximized'] },
    },
  })
}
