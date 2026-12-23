/**
 * Starts waiting for the first response whose method and URL match.
 * Call it before the action that sends the request, then await the promise.
 * `method` may be a string (exact, case-insensitive) or a RegExp.
 */
export function waitForApi(page, method, url, { timeout = 30000 } = {}) {
  const methodMatches = (value) =>
    method instanceof RegExp ? method.test(value) : value.toUpperCase() === method.toUpperCase()
  const urlMatches = (value) => (url instanceof RegExp ? url.test(value) : value.includes(url))
  return page.waitForResponse(
    (response) => methodMatches(response.request().method()) && urlMatches(response.url()),
    { timeout },
  )
}

export const OAUTH_APP_DETAILS = /\/dev-portal\/v1\/oauth-apps\/[^/?]+$/
export const OAUTH_APPS = /\/dev-portal\/v1\/oauth-apps\//
export const AUTO_INSTALLATION = /\/dev-portal\/v1\/installations\/auto$/
