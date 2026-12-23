import { expect } from '@playwright/test'
import { hideCornerWidgets, log, pause } from '../../common/dom.js'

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

export default class CheckInEventPage {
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
    return CheckInEventPage.formatDate(date)
  }

  async expandCheckInMenu() {
    const button = this.page.locator('button').filter({ hasText: /^CheckIN$/i }).first()
    await expect(button).toBeVisible({ timeout: 20000 })
    if ((await button.getAttribute('aria-expanded')) !== 'true') {
      await button.click()
    }
  }

  async openVerifyInPerson() {
    const page = this.page
    await this.expandCheckInMenu()
    const link = page.locator('a').filter({ hasText: /^Verify in Person$/i }).first()
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/checkIn\/verify\/?$/, { timeout: 20000 })
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Events$/ }).first()).toBeVisible()
  }

  async create(event) {
    const start = new Date()
    const end = new Date(start)
    end.setDate(start.getDate() + 3)
    const startDate = event.startDate || this.formatDate(start)
    const endDate = event.endDate || this.formatDate(end)

    await this.openVerifyInPerson()
    await this.pause()
    await this.clickAddEvent()
    await this.pause()
    await this.fillDetails({ ...event, startDate, endDate })
    await this.pause()
    await this.attachRule(event.folder, event.ruleName)
    await this.pause()
    await this.fillWelcome(event.name)
    await this.pause()
    await this.preview(event.name)
    await this.pause()
    await this.save(event.name)
  }

  async clickAddEvent() {
    const page = this.page
    await page.locator('a, button').filter({ hasText: /^Add Event$/ }).first().click()
    await expect(page).toHaveURL(/\/checkIn\/verify\/addEvent/, { timeout: 20000 })
    await expect(page.getByText(/Event Details/).first()).toBeVisible()
  }

  async fillDetails({ name, description, startDate, endDate }) {
    const page = this.page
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
    let closedAttempts = 0
    for (let attempt = 0; ; attempt += 1) {
      const step = await page.evaluate(calendarStep, { target, day })
      if (step.state === 'closed') {
        if (closedAttempts > 4) throw new Error('Calendar did not open')
        closedAttempts += 1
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
    if (!(await dialog.innerText()).includes(ruleName)) {
      await dialog.getByText(folder).first().click()
      await this.pause()
    }
    await dialog.locator('td').filter({ hasText: ruleName }).first().click()
    await this.pause()
    const continueButton = page.getByRole('button', { name: /^Continue$/ }).last()
    await continueButton.scrollIntoViewIfNeeded()
    await expect(continueButton).toBeEnabled()
    await continueButton.click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText(ruleName).first()).toBeVisible()
  }

  async fillWelcome(eventName) {
    const page = this.page
    await page.getByText(/Define Welcome Message/i).first().scrollIntoViewIfNeeded()
    const editor = page.locator('.ql-editor')
    await editor.click()
    await editor.press('Control+A')
    await editor.press('Backspace')
    const styled = async (button, text) => {
      await page.locator(button).click()
      await editor.pressSequentially(text)
      await page.locator(button).click()
    }
    await styled('.ql-bold', 'Welcome')
    await editor.pressSequentially(' to the ')
    await styled('.ql-italic', 'CheckIN')
    await editor.pressSequentially(' ')
    await styled('.ql-underline', 'event')
    await editor.pressSequentially(' ')
    await styled('.ql-bold', eventName)
    await expect.poll(() => editor.innerHTML(), { message: 'welcome text' }).toContain('Welcome')
    await expect.poll(() => editor.innerHTML(), { message: 'event name' }).toContain(eventName)
  }

  async preview(eventName) {
    const page = this.page
    await hideCornerWidgets(page)
    const preview = page.locator('button').filter({ hasText: /^Preview$/i }).first()
    await preview.scrollIntoViewIfNeeded()
    await preview.click()
    await expect(page.getByText(/Scan this QR to enter/i).first()).toBeVisible()
    await expect(page.getByText(/dummy QR code for preview/i).first()).toBeVisible()
    await expect(page.getByText(eventName).first()).toBeVisible()
    await expect(page.locator('img:visible, canvas:visible, svg:visible').first()).toBeVisible()
    await page.locator('button').filter({ hasText: /^Back$/i }).first().click()
    await expect(page.getByText(/Event Details/).first()).toBeVisible()
    await expect(page.getByPlaceholder(/Enter event name/i)).toHaveValue(eventName)
  }

  async save(eventName) {
    const page = this.page
    await hideCornerWidgets(page)
    const save = page.locator('button').filter({ hasText: /^Save$/i }).first()
    await save.scrollIntoViewIfNeeded()
    await expect(save).toBeEnabled()
    await save.click()
    await expect(page).toHaveURL(/\/checkIn\/verify\/?$/, { timeout: 30000 })
    await expect(page.getByText(eventName).first()).toBeVisible()
  }

  hideChatCover() {
    return hideCornerWidgets(this.page)
  }

  async openEventQr(eventName) {
    const page = this.page
    await this.searchEvent(eventName)
    const button = page.locator('tr').filter({ hasText: eventName }).first().locator('button[data-test="button-"]').first()
    await button.scrollIntoViewIfNeeded()
    // The DEV QR page sometimes stays on "Generating QR code..." indefinitely. Reopen it a few times before failing.
    for (let attempt = 1; ; attempt += 1) {
      const popupPromise = page.waitForEvent('popup')
      await button.click()
      this.qrPopup = await popupPromise
      await expect(page).toHaveURL(/\/checkIn\/verify/)

      const popupBody = this.qrPopup.locator('body')
      await expect(popupBody, 'QR window').toContainText('Welcome', { timeout: 60000 })
      await expect(popupBody, 'QR event name').toContainText(eventName, { timeout: 60000 })
      const ready = await expect(popupBody, 'QR window')
        .not.toContainText('Generating QR code...', { timeout: 60000 })
        .then(() => true, () => false)
      if (ready) break
      if (attempt >= 3) throw new Error('QR code was still generating after 3 attempts')
      log(`QR still generating after 60s. Reopening the QR window (attempt ${attempt + 1} of 3).`)
      if (!this.qrPopup.isClosed()) await this.qrPopup.close()
    }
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
          if (/something went wrong/i.test(text)) {
            throw new Error('Alert: the scan showed "something went wrong" instead of Approved or Rejected')
          }
          return /\b(Approved|Rejected)\b/.test(text)
        },
        { timeout: SCAN_TIMEOUT_MS, intervals: [1000], message: 'scan result' },
      )
      .toBe(true)
    const scanResult = /\bApproved\b/.test(text) ? 'Approved' : 'Rejected'
    if (scanResult !== expected) {
      const message = `Scan returned ${scanResult}, expected ${expected}.`
      if (STRICT_SCAN_RESULT) expect(scanResult, message).toBe(expected)
      log(`Warning: ${message} Continuing so the run completes.`)
    }
    return scanResult
  }

  async closeQrTab() {
    expect(this.qrPopup, 'QR window').toBeTruthy()
    if (!this.qrPopup.isClosed()) await this.qrPopup.close()
    expect(this.qrPopup.isClosed()).toBe(true)
    await this.page.bringToFront()
    await expect(this.page).toHaveURL(/\/checkIn\/verify/)
  }
}
