import { test as base, expect } from '@playwright/test'

// In-page helpers used by the DOM finders (see dom.js). Cypress offered
// Cypress.dom.isVisible; this is the closest equivalent inside the page.
function pageHelpers() {
  window.__pwVisible = (el) => {
    if (!el || !el.isConnected) return false
    const style = window.getComputedStyle(el)
    if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) return false
    return Boolean(el.offsetWidth || el.offsetHeight || el.getClientRects().length)
  }
}

// The HubSpot chat bubble floats over bottom-right buttons (Publish, Save) and
// swallows their clicks. It is never part of a test, so keep it hidden.
function hideChatWidget() {
  const hide = () => {
    if (document.getElementById('pw-hide-chat')) return
    const style = document.createElement('style')
    style.id = 'pw-hide-chat'
    style.textContent = '#hubspot-messages-iframe-container { display: none !important; }'
    ;(document.head || document.documentElement).appendChild(style)
  }
  hide()
  document.addEventListener('DOMContentLoaded', hide)
}

// Chrome does not always propagate Playwright's context geolocation override to
// popup tabs opened from the portal, causing getCurrentPosition to time out.
// Supplying the configured coordinates at the page level ensures every tab and
// popup (Dev, Stage, Prod) resolves location immediately without prompting.
function mockGeolocation(coords) {
  if (!coords || !navigator.geolocation) return
  const makePosition = () => ({
    coords: {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy ?? 20,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  })
  const geo = navigator.geolocation
  geo.getCurrentPosition = (success) => {
    if (typeof success === 'function') setTimeout(() => success(makePosition()), 0)
  }
  geo.watchPosition = (success) => {
    if (typeof success === 'function') setTimeout(() => success(makePosition()), 0)
    return 1
  }
  geo.clearWatch = () => {}
}

export const test = base.extend({
  context: async ({ context, geolocation }, use) => {
    await context.addInitScript(pageHelpers)
    await context.addInitScript(hideChatWidget)
    if (geolocation) await context.addInitScript(mockGeolocation, geolocation)
    await use(context)
  },
})

export { expect }
