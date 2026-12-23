import { expect } from '@playwright/test'
import fs from 'node:fs'
import { hideCornerWidgets, log, pause } from '../../common/dom.js'
import { readJson, writeJson } from '../../common/files.js'
import { currentTarget, projectPath } from '../support/target.js'

const SCAN_TIMEOUT_MS = 300000
// false: a scan that differs from the expected Approved/Rejected is logged, not failed.
// Set to true to make the expected scan result a hard assertion again.
const STRICT_SCAN_RESULT = true

// Runs inside the page. Finds the open calendar, compares the shown month with
// the target and marks either the day to click or the month arrow to press.
function calendarStep({ target, day }) {
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
  const visible = (el) => window.__pwVisible(el)
  const monthIndex = (text) => {
    const month = months.findIndex((name) => text.toUpperCase().includes(name))
    const year = (text.match(/20\d{2}/) || [])[0]
    if (month < 0 || !year) return null
    return Number(year) * 12 + month
  }
  document.querySelectorAll('[data-pw-calendar]').forEach((el) => el.removeAttribute('data-pw-calendar'))

  const header = [...document.querySelectorAll('body *')].find((el) => {
    if (!visible(el)) return false
    const text = (el.innerText || '').replace(/\s+/g, ' ').trim().toUpperCase()
    if (!months.includes(text)) return false
    return ![...el.children].some((child) => months.includes((child.innerText || '').trim().toUpperCase()))
  })
  if (!header) return { state: 'closed' }

  let headerText = (header.parentElement?.innerText || header.innerText || '').replace(/\s+/g, ' ')
  for (let node = header; node && node !== document.body; node = node.parentElement) {
    const text = (node.innerText || '').replace(/\s+/g, ' ').trim()
    if (text.length < 80 && monthIndex(text) !== null) {
      headerText = text
      break
    }
  }
  let root = header.parentElement
  for (let node = header; node && node !== document.body; node = node.parentElement) {
    const text = node.innerText || ''
    if (/Sun/i.test(text) && /Sat/i.test(text) && text.length < 900) {
      root = node
      break
    }
  }

  const shown = monthIndex(headerText)
  if (shown === target) {
    const dayText = String(day)
    const darkness = (el) => {
      const [red, green, blue] = (window.getComputedStyle(el).color.match(/\d+/g) || ['255', '255', '255']).map(Number)
      return red + green + blue
    }
    const matches = [...root.querySelectorAll('button, td, div, span')].filter((el) => {
      if (!visible(el)) return false
      // Skip stale or animating copies with no box (e.g. scaled to 0), which Playwright treats as hidden.
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) return false
      if ((el.innerText || '').trim() !== dayText) return false
      return ![...el.children].some((child) => (child.innerText || '').trim() === dayText)
    })
    if (!matches.length) return { state: 'missing-day' }
    matches.sort((a, b) => darkness(a) - darkness(b))[0].setAttribute('data-pw-calendar', 'day')
    return { state: 'day' }
  }

  const nav = [...root.querySelectorAll('button')].filter((el) => visible(el) && !/^\d+$/.test((el.innerText || '').trim()))
  const button = shown < target ? nav[nav.length - 1] : nav[0]
  if (!button) return { state: 'missing-nav' }
  button.setAttribute('data-pw-calendar', 'nav')
  return { state: 'nav' }
}

export default class AddEventPage {
  constructor(page) {
    this.page = page
    this.qrPopup = null
  }

  pause() {
    return pause(this.page)
  }

  static formatDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${month}/${day}/${date.getFullYear()}`
  }

  formatDate(date) {
    return AddEventPage.formatDate(date)
  }

  async create(event) {
    const start = new Date()
    const end = new Date(start)
    end.setDate(start.getDate() + 3)
    const startDate = event.startDate || this.formatDate(start)
    const endDate = event.endDate || this.formatDate(end)

    await this.openEvents()
    await this.pause()
    await this.clickAddEvent()
    await this.pause()
    await this.fillDetails({ ...event, startDate, endDate })
    await this.pause()
    await this.attachRule(event.folder, event.ruleName)
    await this.pause()
    await this.fillWelcome(event.name)
    await this.pause()
    await this.save(event.name)
  }

  async expandAgeAppMenu() {
    const button = this.page.getByRole('button', { name: /^Age App$/ })
    await expect(button).toBeVisible({ timeout: 20000 })
    if ((await button.getAttribute('aria-expanded')) !== 'true') {
      await button.click()
    }
  }

  async openEvents() {
    const page = this.page
    await this.expandAgeAppMenu()
    const link = page.locator('a').filter({ hasText: /^Events$/ }).first()
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/age-app\/events\/?$/, { timeout: 20000 })
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Events$/ }).first()).toBeVisible()
  }

  async clickAddEvent() {
    const page = this.page
    await page.locator('a, button').filter({ hasText: /^Add (New )?Event$/ }).first().click()
    await expect(page).toHaveURL(/\/age-app\/events\/add/, { timeout: 20000 })
    await expect(page.getByText(/Event Details/).first()).toBeVisible()
  }

  async fillDetails({ name, description, startDate, endDate }) {
    const page = this.page
    await page.getByText(/In-Person/).first().click()
    const nameInput = page.getByPlaceholder(/Enter event name/i)
    await nameInput.fill(name)
    await expect(nameInput).toHaveValue(name)
    await this.fillDate(/Start Date/i, startDate)
    await this.fillDate(/End Date/i, endDate)
    const descriptionInput = page.getByPlaceholder(/Enter event description/i)
    await descriptionInput.fill(description)
    await expect(descriptionInput).toHaveValue(description)
  }

  async fillDate(label, value, dismissLabel = /Event Details/) {
    const [month, day, year] = value.split('/').map(Number)
    const input = this.page.locator('label').filter({ hasText: label }).first().locator('..').locator('input:visible').first()
    await input.click()
    await this.chooseDate(input, month, year, day, dismissLabel)
  }

  async chooseDate(input, month, year, day, dismissLabel = /Event Details/) {
    const page = this.page
    const target = year * 12 + (month - 1)
    for (let attempt = 0; ; attempt += 1) {
      const step = await page.evaluate(calendarStep, { target, day })
      if (step.state === 'closed') {
        if (attempt > 4) throw new Error('Calendar did not open')
        await input.click()
        await this.pause()
        continue
      }
      if (step.state === 'day') {
        // The calendar can re-render or animate, so a marked day may not be clickable yet. Re-read it and retry.
        const clicked = await page
          .locator('[data-pw-calendar="day"]')
          .click({ timeout: 3000 })
          .then(() => true, () => false)
        if (!clicked) {
          if (attempt > 14) throw new Error(`Calendar day ${day} was never clickable`)
          await this.pause()
          continue
        }
        await page.getByText(dismissLabel).first().click()
        await expect(input).toHaveValue(this.formatDate(new Date(year, month - 1, day)))
        return
      }
      if (step.state !== 'nav') throw new Error(`Calendar could not pick ${month}/${day}/${year} (${step.state})`)
      if (attempt > 14) throw new Error(`Calendar did not reach ${month}/${year}`)
      await page.locator('[data-pw-calendar="nav"]').click()
      await this.pause()
    }
  }

  async attachRule(folder, ruleName) {
    const page = this.page
    const library = page.getByRole('button', { name: /Add Rule from Library/i })
    await library.scrollIntoViewIfNeeded()
    await library.click()
    // Headless UI's role="dialog" wrapper has no box of its own, so wait on the visible "Add Rule" heading instead.
    const dialog = page.getByRole('dialog').filter({ has: page.getByText(/^Add Rule$/) })
    await expect(dialog.getByText(/^Add Rule$/).first()).toBeVisible()
    if (!(await dialog.textContent()).includes(ruleName)) {
      await dialog.getByText(folder).first().click()
      await this.pause()
    }
    await dialog.locator('td').filter({ hasText: ruleName }).first().click()
    await this.pause()
    await this.clickContinue()

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText(ruleName).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Change Rule/i })).toBeVisible()
  }

  async clickContinue() {
    const button = this.page.getByRole('button', { name: /^Continue$/ }).last()
    await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(button).toBeEnabled()
    await button.click()
  }

  async fillWelcome(eventName) {
    const page = this.page
    await page.getByText(/Define Welcome Message/i).first().scrollIntoViewIfNeeded()
    const editor = page.locator('.ql-editor')
    await editor.click()
    const styled = async (button, text) => {
      await page.locator(button).click()
      await editor.pressSequentially(text)
      await page.locator(button).click()
    }
    await styled('.ql-bold', 'Welcome')
    await editor.pressSequentially(' to the ')
    await styled('.ql-italic', 'Age App')
    await editor.pressSequentially(' ')
    await styled('.ql-underline', 'event')
    await editor.pressSequentially(' ')
    await styled('.ql-bold', eventName)

    const content = () =>
      editor.evaluate((el) => ({
        html: el.innerHTML,
        boldText: [...el.querySelectorAll('strong, b')].map((node) => node.textContent).join('\n'),
      }))
    await expect.poll(async () => (await content()).html, { message: 'welcome text' }).toContain('Welcome')
    await expect.poll(async () => (await content()).html, { message: 'event name' }).toContain(eventName)
    await expect.poll(async () => (await content()).boldText, { message: 'bold event name' }).toContain(eventName)
    await expect.poll(async () => (await content()).html, { message: 'italic' }).toMatch(/<(em|i)\b/i)
    await expect.poll(async () => (await content()).html, { message: 'underline' }).toMatch(/<u\b/i)
  }

  submitButton() {
    return this.page.locator('button[data-test="button-submit-button"]')
  }

  async save(eventName) {
    const page = this.page
    await this.hideChatCover()
    const button = this.submitButton()
    await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(button).toBeEnabled()
    await button.click()
    await expect(page).toHaveURL(/\/age-app\/events\/?$/, { timeout: 30000 })
    await expect(page.getByText(eventName).first()).toBeVisible()
  }

  async expectEmptyFormValidation() {
    const page = this.page
    await this.hideChatCover()
    const button = this.submitButton()
    await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await button.click({ force: true })
    await button.evaluate((el) => el.closest('form')?.requestSubmit())
    await expect(page).toHaveURL(/\/age-app\/events\/add/)
    for (const message of [
      'Complete required details.',
      'Event name is required',
      'Start Date is required',
      'Business Rule is required',
    ]) {
      await expect(page.getByText(message).first()).toBeVisible()
    }
    await expect(page.getByPlaceholder(/Enter event name/i), 'event name highlight').toHaveClass(/red/)
  }

  hideChatCover() {
    return hideCornerWidgets(this.page)
  }

  async openEventQr(eventName) {
    const page = this.page
    await this.searchEvent(eventName)
    const button = page.locator('tr').filter({ hasText: eventName }).first().locator('button[data-test="button-"]').first()
    await button.evaluate((el) => el.scrollIntoView({ inline: 'end', block: 'center' }))
    const popupPromise = page.waitForEvent('popup')
    await button.click()
    this.qrPopup = await popupPromise
    await expect(page).toHaveURL(/\/age-app\/events/)

    expect(this.qrPopup.isClosed(), 'QR window closed').toBe(false)
    const popupBody = this.qrPopup.locator('body')
    await expect(popupBody, 'QR window').toContainText('Welcome', { timeout: 60000 })
    await expect(popupBody, 'QR event name').toContainText(eventName, { timeout: 60000 })
    await expect(popupBody, 'QR window').not.toContainText('Generating QR code...', { timeout: 60000 })
    await this.qrPopup.bringToFront()
  }

  async searchEvent(eventName) {
    const page = this.page
    await page.evaluate(() => {
      const inputs = [...document.querySelectorAll('input')].filter((el) => window.__pwVisible(el))
      const search = inputs.find((el) => /search/i.test(`${el.placeholder} ${el.getAttribute('aria-label') || ''}`))
      const field = search || inputs[inputs.length - 1]
      document.querySelectorAll('[data-pw-search]').forEach((el) => el.removeAttribute('data-pw-search'))
      field?.setAttribute('data-pw-search', 'event')
    })
    const field = page.locator('[data-pw-search="event"]')
    await field.fill(eventName)
    await this.pause()
    await expect(page.locator('tr').filter({ hasText: eventName }).first()).toBeVisible({ timeout: 20000 })
  }

  async waitForScanResult(expected) {
    log(`Scan the QR in the opened window. This scan should come back ${expected}.`)
    const popup = this.qrPopup
    expect(popup, 'QR window').toBeTruthy()
    let text = ''
    await expect
      .poll(
        async () => {
          text = await popup.locator('body').innerText()
          if (/something went wrong/i.test(text)) return 'something went wrong'
          return /\b(Approved|Rejected)\b/.test(text) ? 'result' : 'waiting'
        },
        {
          timeout: SCAN_TIMEOUT_MS,
          intervals: [1000],
          message: 'Alert: the scan showed "something went wrong" instead of Approved or Rejected (scan result)',
        },
      )
      .toBe('result')
    const scanResult = /\bApproved\b/.test(text) ? 'Approved' : 'Rejected'
    if (scanResult !== expected) {
      const message = `Scan returned ${scanResult}, expected ${expected}.`
      if (STRICT_SCAN_RESULT) expect(scanResult, message).toBe(expected)
      log(`Warning: ${message} Continuing so the run completes.`)
    }
    return scanResult
  }

  pwaSessionFile() {
    return projectPath(`.auth/pwa-${currentTarget().name}.json`)
  }

  async openPwaTab(pwaUrl) {
    const context = this.page.context()
    const file = this.pwaSessionFile()
    const saved = fs.existsSync(file) ? readJson(file) : null
    if (saved) {
      if (saved.cookies?.length) await context.addCookies(saved.cookies)
      await context.addInitScript((origins) => {
        const entry = origins.find((item) => item.origin === window.location.origin)
        if (!entry) return
        for (const [area, items] of [
          [window.localStorage, entry.localStorage],
          [window.sessionStorage, entry.sessionStorage],
        ]) {
          for (const { name, value } of items || []) {
            if (area.getItem(name) === null) area.setItem(name, value)
          }
        }
      }, saved.origins || [])
      log(`Restored saved PWA session (${file}).`)
    }
    this.pwaPage = await context.newPage()
    await this.pwaPage.goto(pwaUrl, { waitUntil: 'domcontentloaded' })
    await this.pwaPage.bringToFront()
    log(`Opened PWA in a new tab (${pwaUrl}).`)
    return this.pwaPage
  }

  async savePwaSession() {
    if (!this.pwaPage || this.pwaPage.isClosed()) return
    const file = this.pwaSessionFile()
    const state = await this.pwaPage.context().storageState()
    const sessionStorage = await this.pwaPage.evaluate(() =>
      Object.keys(window.sessionStorage).map((name) => ({ name, value: window.sessionStorage.getItem(name) })),
    )
    const origin = await this.pwaPage.evaluate(() => window.location.origin)
    const origins = state.origins
      .filter((item) => item.origin === origin)
      .map((item) => ({ ...item, sessionStorage }))
    if (!origins.length) origins.push({ origin, localStorage: [], sessionStorage })
    const pwaHost = new URL(origin).hostname
    const cookies = state.cookies.filter((c) => c.domain.includes(pwaHost) || pwaHost.endsWith(c.domain.replace(/^\./, '')))
    writeJson(file, { cookies, origins, savedAt: new Date().toISOString() })
    log(`Saved PWA session (${file}) for subsequent tests.`)
  }

  async closePwaTab() {
    if (this.pwaPage && !this.pwaPage.isClosed()) {
      await this.pwaPage.close()
    }
  }

  async closeQrTab() {
    expect(this.qrPopup, 'QR window').toBeTruthy()
    if (!this.qrPopup.isClosed()) await this.qrPopup.close()
    expect(this.qrPopup.isClosed()).toBe(true)
    await this.page.bringToFront()
    await expect(this.page).toHaveURL(/\/age-app\/events/)
  }
}