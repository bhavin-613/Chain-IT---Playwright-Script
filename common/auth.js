import fs from 'node:fs'
import path from 'node:path'
import { log } from './dom.js'
import { readJson, writeJson } from './files.js'

const QR_LOGIN_TIMEOUT_MS = 300000
const SESSION_CHECK_TIMEOUT_MS = 30000
const SKIP_RESTORE_FLAG = '__pw_no_restore'

// Replays saved localStorage and sessionStorage before the app's scripts run.
// Playwright's storageState keeps cookies and localStorage but not sessionStorage,
// which cy.session restored for these portals. The skip flag lets an expired
// session be thrown away without the init script putting it back.
function restoreStorage({ saved, skipFlag }) {
  if (window.sessionStorage.getItem(skipFlag)) return
  const entry = saved.find((item) => item.origin === window.location.origin)
  if (!entry) return
  for (const [area, items] of [
    [window.localStorage, entry.localStorage],
    [window.sessionStorage, entry.sessionStorage],
  ]) {
    for (const { name, value } of items || []) {
      if (area.getItem(name) === null) area.setItem(name, value)
    }
  }
}

async function saveSession(page, file) {
  const state = await page.context().storageState()
  const sessionStorage = (
    await page.evaluate(() =>
      Object.keys(window.sessionStorage).map((name) => ({ name, value: window.sessionStorage.getItem(name) })),
    )
  ).filter((item) => item.name !== SKIP_RESTORE_FLAG)
  const origin = await page.evaluate(() => window.location.origin)
  const origins = state.origins.map((item) => ({ ...item, sessionStorage: item.origin === origin ? sessionStorage : [] }))
  if (!origins.some((item) => item.origin === origin)) origins.push({ origin, localStorage: [], sessionStorage })
  writeJson(file, { cookies: state.cookies, origins, savedAt: new Date().toISOString() })
}

async function loadSession(page, file) {
  const saved = readJson(file)
  if (!saved) return false
  if (saved.cookies?.length) await page.context().addCookies(saved.cookies)
  await page.context().addInitScript(restoreStorage, { saved: saved.origins || [], skipFlag: SKIP_RESTORE_FLAG })
  return true
}

/** Drops a rejected session so the QR page starts clean. */
async function discardSession(page) {
  await page.context().clearCookies()
  await page
    .evaluate((flag) => {
      window.localStorage.clear()
      window.sessionStorage.clear()
      window.sessionStorage.setItem(flag, '1')
    }, SKIP_RESTORE_FLAG)
    .catch(() => {})
}

/** Opens `url`, retrying when the app's own redirect aborts the navigation. */
export async function gotoStable(page, url, { attempts = 4 } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      return
    } catch (error) {
      if (attempt >= attempts || !/ERR_ABORTED|interrupted by another navigation/i.test(error.message)) throw error
      await page.waitForTimeout(1500)
    }
  }
}

/**
 * True when the cached session opens the portal. The portal shows a loader and
 * redirects to the QR page client-side, so a session only counts as valid once the
 * loader is gone and the URL is still a logged-in URL.
 */
async function sessionStillValid(page, { checkUrl, isLoggedIn, isLoading }) {
  await gotoStable(page, checkUrl)
  const deadline = Date.now() + SESSION_CHECK_TIMEOUT_MS
  let settledSince = null
  while (Date.now() < deadline) {
    if (!isLoggedIn(new URL(page.url()))) return false
    const loading = isLoading ? await isLoading(page).catch(() => true) : false
    if (loading) {
      settledSince = null
    } else {
      settledSince ??= Date.now()
      if (Date.now() - settledSince >= 2000) return true
    }
    await page.waitForTimeout(500)
  }
  return false
}

/**
 * QR-scan login with a cached session (replaces cy.session + cacheAcrossSpecs).
 * - `key` names the cache file under `<authDir>/<key>.json`.
 * - `checkUrl` is opened to validate a cached session.
 * - `loginUrl` shows the QR code when a scan is needed.
 * - `isLoggedIn(url)` returns true once the portal has opened.
 * - `isLoading(page)` (optional) returns true while the portal still shows its loader.
 */
export async function loginWithQr(page, { authDir, key, checkUrl, loginUrl, isLoggedIn, isLoading, onLoginPage }) {
  const file = path.join(authDir, `${key}.json`)

  if (fs.existsSync(file) && (await loadSession(page, file))) {
    if (await sessionStillValid(page, { checkUrl, isLoggedIn, isLoading })) return
    log(`Saved session "${key}" expired. A new QR scan is needed.`)
    await discardSession(page)
  }

  await gotoStable(page, loginUrl)
  if (onLoginPage) await onLoginPage(page)
  log('>>> SCAN THE QR CODE NOW with your phone. The test continues after the portal opens (5 minute limit).')
  await page.waitForURL((url) => isLoggedIn(url), { timeout: QR_LOGIN_TIMEOUT_MS })
  await page.waitForLoadState('domcontentloaded')
  if (isLoading) await waitUntilLoaded(page, isLoading)
  await saveSession(page, file)
  log(`Saved session "${key}" for the next runs.`)
}

async function waitUntilLoaded(page, isLoading) {
  const deadline = Date.now() + SESSION_CHECK_TIMEOUT_MS
  while (Date.now() < deadline) {
    if (!(await isLoading(page).catch(() => true))) return
    await page.waitForTimeout(500)
  }
}
