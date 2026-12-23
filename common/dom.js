import { expect } from '@playwright/test'

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function exact(value) {
  return new RegExp(`^${escapeRegExp(value)}$`, 'i')
}

export function log(message) {
  console.log(`  » ${message}`)
}

export function pause(page, ms = 500) {
  return page.waitForTimeout(ms)
}

/**
 * Runs `finder` inside the page until it returns an element, then returns it as
 * an ElementHandle. This replaces Cypress code that walked `$body.find('*')`
 * inside `.then()` / `.should()` callbacks. `finder` must be self-contained;
 * it may use `window.__pwVisible(el)` from test.js.
 */
export async function findElement(page, finder, arg, { timeout = 10000, message = 'element' } = {}) {
  const deadline = Date.now() + timeout
  let lastError
  for (;;) {
    try {
      const handle = await page.evaluateHandle(finder, arg)
      const element = handle.asElement()
      if (element) return element
      await handle.dispose()
    } catch (error) {
      lastError = error
    }
    if (Date.now() > deadline) {
      throw new Error(`Timed out after ${timeout}ms waiting for ${message}${lastError ? `: ${lastError.message}` : ''}`)
    }
    await page.waitForTimeout(250)
  }
}

let markCounter = 0

/**
 * Like findElement, but tags the element with a data attribute and returns a
 * Locator for it, so later steps can scope inside it (Cypress `.as('alias')`).
 */
export async function findLocator(page, finder, arg, options) {
  const element = await findElement(page, finder, arg, options)
  markCounter += 1
  const mark = `pw-${Date.now()}-${markCounter}`
  await element.evaluate((el, value) => el.setAttribute('data-pw-mark', value), mark)
  await element.dispose()
  return page.locator(`[data-pw-mark="${mark}"]`)
}

/** Retries an in-page check until it returns a truthy value (Cypress `.should(cb)`). */
export async function waitForPage(page, fn, arg, { timeout = 10000, message = 'condition' } = {}) {
  await expect
    .poll(async () => Boolean(await page.evaluate(fn, arg).catch(() => false)), { timeout, message })
    .toBe(true)
}

/** Text of the whole page plus the values typed into inputs and textareas. */
export function pageTextWithValues(page) {
  return page.evaluate(() => {
    const typed = [...document.querySelectorAll('input, textarea')].map((el) => el.value).join('\n')
    return `${document.body.innerText}\n${typed}`
  })
}

/** Hides small fixed widgets (chat bubbles) that sit over bottom-right buttons. */
export function hideCornerWidgets(page) {
  return page.evaluate(() => {
    document.querySelectorAll('body *').forEach((el) => {
      const style = window.getComputedStyle(el)
      if (style.position !== 'fixed') return
      const box = el.getBoundingClientRect()
      const covers =
        box.width < 120 && box.height < 120 && box.right > window.innerWidth - 140 && box.bottom > window.innerHeight - 140
      if (covers) el.style.setProperty('display', 'none', 'important')
    })
  })
}

/**
 * Scrolls a [role="option"] menu until one option matches, then clicks it.
 * `matchers` are tried in order: the first is preferred, the rest are fallbacks
 * once the list stops changing (same behaviour as the Cypress pickOption).
 */
export async function pickOption(page, matchers, { maxAttempts = 80, stopWhenStalled = true } = {}) {
  const list = Array.isArray(matchers) ? matchers : [matchers]
  const sources = list.map((pattern) => ({ source: pattern.source, flags: pattern.flags }))
  let previous = ''
  for (let attempt = 0; ; attempt += 1) {
    await expect(page.locator('[role="option"]:visible').first()).toBeVisible({ timeout: 10000 })
    const state = await page.evaluate((patterns) => {
      const options = [...document.querySelectorAll('[role="option"]')].filter((el) => window.__pwVisible(el))
      const labels = options.map((el) => (el.innerText || '').trim()).filter(Boolean)
      const regexes = patterns.map(({ source, flags }) => new RegExp(source, flags))
      return {
        labels,
        preferred: labels.findIndex((text) => regexes[0].test(text)),
        fallback: labels.findIndex((text) => regexes.slice(1).some((re) => re.test(text))),
      }
    }, sources)
    const current = state.labels.join('|')
    const stalled = stopWhenStalled && current === previous && attempt > 2
    const chosen = state.preferred >= 0 ? state.labels[state.preferred] : null
    if (chosen) {
      await page.locator('[role="option"]:visible').filter({ hasText: exact(chosen) }).first().click({ force: true })
      return chosen
    }
    if (attempt >= maxAttempts || stalled) {
      if (state.fallback >= 0) {
        const fallback = state.labels[state.fallback]
        await page.locator('[role="option"]:visible').filter({ hasText: exact(fallback) }).first().click({ force: true })
        return fallback
      }
      throw new Error(`No option matched. Visible options: ${state.labels.join(' | ')}`)
    }
    await page.evaluate(() => {
      const options = [...document.querySelectorAll('[role="option"]')].filter((el) => window.__pwVisible(el))
      const menu = options[options.length - 1]?.parentElement
      if (menu) menu.scrollTop += Math.max(menu.clientHeight, 80)
    })
    await page.waitForTimeout(200)
    previous = current
  }
}

/** Nearest following text for a label element (sibling first, then the parent row). */
export function nearbyValue(page, labelPattern) {
  return page.evaluate(
    ({ source, flags }) => {
      const pattern = new RegExp(source, flags)
      const label = [...document.querySelectorAll('body *')].find((el) => {
        if (!window.__pwVisible(el)) return false
        if (!pattern.test((el.innerText || '').trim())) return false
        return ![...el.children].some((child) => pattern.test((child.innerText || '').trim()))
      })
      if (!label) return null
      const siblingText = (label.nextElementSibling?.innerText || '').replace(/\s+/g, ' ').trim()
      if (siblingText) return siblingText
      const text = (label.parentElement?.innerText || '').replace(/\s+/g, ' ').trim()
      return text.replace(new RegExp(pattern.source.replace(/^\^|\$$/g, ''), 'i'), '').trim()
    },
    { source: labelPattern.source, flags: labelPattern.flags },
  )
}
