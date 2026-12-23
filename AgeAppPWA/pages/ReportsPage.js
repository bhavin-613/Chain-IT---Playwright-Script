import { expect } from '@playwright/test'
import { escapeRegExp, exact, hideCornerWidgets, log, nearbyValue, pause, pickOption } from '../../common/dom.js'
import AddEventPage from './AddEventPage.js'

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

export default class ReportsPage {
  constructor(page) {
    this.page = page
    this.events = new AddEventPage(page)
  }

  pause() {
    return pause(this.page)
  }

  reportsLink() {
    return this.page.locator('a').filter({ hasText: /^(Reports|Results)$/ }).first()
  }

  async open() {
    const page = this.page
    await this.events.expandAgeAppMenu()
    await expect(this.reportsLink()).toBeVisible()
    await this.reportsLink().click()
    await expect(page).toHaveURL(/\/age-app\/(reports|results)/, { timeout: 20000 })
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^(Reports|Results)$/ }).first()).toBeVisible()
  }

  async create(report) {
    const page = this.page
    await page.getByRole('button', { name: /^New Report$/ }).click()
    await expect(page).toHaveURL(/\/generate-report/, { timeout: 20000 })
    await expect(page.getByText(/Report Details/).first()).toBeVisible()
    await this.pause()

    const name = page.getByPlaceholder(/^Report name$/i)
    await name.fill(report.name)
    await expect(name).toHaveValue(report.name)
    await this.pause()
    await this.selectByLabel(/Verification Type/i, /^In Person Event$/i)
    await this.pause()
    await this.selectByLabel(/Event name/i, report.eventName, { typed: true })
    await this.pause()
    await this.selectByLabel(/Event Status/i, report.eventStatus || /^Both$/i)
    await this.pause()
    await this.events.fillDate(/Start Date/i, report.startDate, /Report Details/)
    await this.pause()
    await this.events.fillDate(/End Date/i, report.endDate, /Report Details/)
    await this.pause()
    await this.selectByLabel(/Report Type/i, report.reportType || /^Detailed$/i)
    await this.pause()
    const description = page
      .locator('label')
      .filter({ hasText: /Report Description/i })
      .first()
      .locator('..')
      .locator('textarea:visible, input:visible')
      .first()
    await description.fill(report.description)
    await expect(description).toHaveValue(report.description)
    await this.pause()
    await this.generate()
    await expect(page).not.toHaveURL(/\/generate-report/, { timeout: 30000 })
    await expect(page.getByText(report.name).first()).toBeVisible()
  }

  eventRow(eventName) {
    return this.page.locator('tr').filter({ hasText: eventName }).first()
  }

  async verify(report) {
    const page = this.page
    const audit = { who: {}, what: {}, when: {}, where: {}, bugs: [] }
    const today = new Date()
    const scannedOn = `${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}/${today.getFullYear()}`

    await this.reportsLink().click()
    await expect(page).toHaveURL(/\/age-app\/(reports|results)\/?$/, { timeout: 20000 })
    await page.locator('input[placeholder*="Search" i]').first().fill(report.name)
    await this.pause()
    const reportRow = page.locator('tr').filter({ hasText: report.name }).first()
    await expect(reportRow).toBeVisible()
    await reportRow.dblclick()
    await expect(page.getByText(/Report Output/).first()).toBeVisible()
    await this.rejectPageError()

    const row = this.eventRow(report.eventName)
    await expect(row, 'event name').toContainText(report.eventName)
    await expect(row, 'transaction date').toContainText(scannedOn)
    await expect(row, 'result').toContainText(report.expectedResult)
    await expect(row, 'result error').not.toContainText(/something went wrong/i)
    const flat = ((await row.textContent()) || '').replace(/\s+/g, ' ').trim()
    audit.reportOutput = flat
    audit.transactionId = (flat.match(UUID) || [])[0] || ''
    audit.transactionDate = (flat.match(/\d{1,2}\/\d{1,2}\/\d{4},\s*\d{1,2}:\d{2}:\d{2}\s*[AP]M/i) || [])[0] || scannedOn

    const viewResults = row.getByText(/View Results/i).first()
    await viewResults.scrollIntoViewIfNeeded()
    await viewResults.click()
    await expect(page.getByText(/View Conditions/).first()).toBeVisible()
    await this.rejectPageError()
    if (!(await this.recordMissingResults(audit, 'View Conditions'))) {
      for (const condition of this.shownConditions(report)) {
        await expect(page.getByText(condition).first()).toBeVisible()
      }
      await expect(page.locator('body'), 'condition result').toContainText(/Pass|Fail/)
    }

    await page.locator('a').filter({ hasText: /^Report Output$/ }).first().click()
    await expect(page).not.toHaveURL(/\/view/, { timeout: 20000 })
    await this.eventRow(report.eventName).getByText(/[0-9a-f]{8}-[0-9a-f]{4}-/i).first().click()
    await expect(this.touchAuditButton()).toBeVisible()
    await this.checkTouchAudit(report, audit)
    return audit
  }

  touchAuditButton() {
    return this.page.locator('button').filter({ hasText: /^Touch Audit$/ }).first()
  }

  async checkTouchAudit(report, audit) {
    const page = this.page
    // Rejected scans leave most audit fields empty (for example VDT Minted), so only Passed reports must have them.
    const soft = report.expectedResult !== 'Passed'
    await this.touchAuditButton().click()
    await this.openAuditTab(/Who/i)
    await this.requireValue('Presenter', { soft })
    await this.capturePresenter(audit.who)

    await this.openAuditTab(/What/i)
    const images = page.locator('img:visible, canvas:visible')
    await expect.poll(() => images.count()).toBeGreaterThan(0)
    audit.what['QR image'] = (await images.count()) > 0 ? 'Shown' : 'Missing'
    const whatLabels = ['Transaction Ref Number', 'Event Name', 'Transaction Status', 'Wallet ID', 'Metadata Link']
    for (const label of whatLabels) await this.requireValue(label, { soft })
    await this.captureFields(audit.what, whatLabels)
    await expect
      .poll(() => nearbyValue(page, exact('Transaction Status')), { message: 'transaction status' })
      .toContain(report.expectedResult)
    await expect(page.getByText(report.eventName).first()).toBeVisible()
    if (await this.recordMissingResults(audit, 'What tab, Attribute(s) Evaluated')) {
      audit.what['Attributes evaluated'] = 'No results available to show for this execution'
    } else {
      for (const condition of this.shownConditions(report)) {
        await expect(page.getByText(condition).first()).toBeVisible()
      }
      await this.captureAttributes(audit.what)
    }

    await this.openAuditTab(/When/i)
    const whenLabels = ['Verified Event Check', 'VDT Minted', 'Blockchain', 'Status', 'Owner Wallet ID', 'Token Type']
    // While the transaction is still INITIALIZED, minting has not finished, so VDT Minted is not filled in yet.
    const mintingPending = /INITIALIZED/i.test((await this.page.locator('body').textContent()) || '')
    if (mintingPending) log('Note: transaction is INITIALIZED, so VDT Minted is not set yet. Continuing to the Where tab.')
    for (const label of whenLabels) {
      await this.requireValue(label, { soft: soft || (mintingPending && label === 'VDT Minted') })
    }
    await this.captureFields(audit.when, whenLabels)
    await this.captureOptionalFields(audit.when, ['Transaction Hash', 'Block', 'Token ID'])

    await this.openAuditTab(/Where/i)
    const whereLabels = ['Full Address', 'Device Name', 'CDR', 'IP Address']
    for (const label of whereLabels) await this.requireValue(label, { soft })
    await this.captureFields(audit.where, whereLabels)
    const map = page.locator('.gm-style, iframe[src*="map"], [aria-label*="Map" i]')
    await expect.poll(() => map.count(), { message: 'map' }).toBeGreaterThan(0)
    audit.where.Map = (await map.count()) > 0 ? 'Shown' : 'Missing'
    await this.rejectPageError()
  }

  async capturePresenter(target) {
    target.Presenter = await nearbyValue(this.page, /^Presenter$/i)
    target['Presenter block'] = await this.page.evaluate(() => {
      const label = [...document.querySelectorAll('body *')].find((el) => {
        if (!window.__pwVisible(el) || !/^Presenter$/i.test((el.innerText || '').trim())) return false
        return ![...el.children].some((child) => /^Presenter$/i.test((child.innerText || '').trim()))
      })
      let node = label
      let details = ''
      for (let depth = 0; depth < 6 && node; depth += 1) {
        const text = (node.innerText || '').replace(/\s+/g, ' ').trim()
        if (/Presenter/i.test(text) && text.length > 12 && text.length < 500) details = text
        node = node.parentElement
      }
      return details
    })
  }

  async captureAttributes(target) {
    target['Attributes evaluated'] = await this.page.evaluate(() => {
      const label = [...document.querySelectorAll('body *')].find((el) => {
        if (!window.__pwVisible(el) || !/Full Name/i.test(el.innerText || '')) return false
        return ![...el.children].some((child) => /Full Name/i.test(child.innerText || ''))
      })
      let node = label
      while (node && node !== document.body) {
        const text = (node.innerText || '').replace(/\s+/g, ' ').trim()
        if (/Full Name/i.test(text) && /Sex/i.test(text) && text.length < 2000) return text
        node = node.parentElement
      }
      return ''
    })
  }

  async captureFields(target, labels) {
    for (const label of labels) {
      target[label] = (await nearbyValue(this.page, exact(label))) || ''
    }
  }

  async captureOptionalFields(target, labels) {
    for (const label of labels) {
      const value = await nearbyValue(this.page, exact(label))
      if (value !== null) target[label] = value
    }
  }

  async recordMissingResults(audit, place) {
    const text = await this.page.locator('body').textContent()
    if (!/no results available to show for this execution/i.test(text || '')) return false
    const entry = `${place} showed "No results available to show for this execution" instead of the rule result.`
    if (!audit.bugs.includes(entry)) audit.bugs.push(entry)
    log(`Bug: ${entry}`)
    return true
  }

  shownConditions(report) {
    return report.groups.flat().map((condition) => {
      const attribute = escapeRegExp(condition.attribute)
      const operator = escapeRegExp(condition.operator).replace(/\s+/g, '\\s+')
      const value = escapeRegExp(String(condition.value).replace(/^Level\s+/i, ''))
      return new RegExp(`${attribute}\\s+${operator}[\\s\\S]{0,40}${value}`, 'i')
    })
  }

  async openAuditTab(name) {
    await this.page.locator('button, [role="tab"]').filter({ hasText: name }).first().click()
    await this.rejectPageError()
  }

  async requireValue(label, { soft = false } = {}) {
    const found = await expect
      .poll(async () => (await nearbyValue(this.page, exact(label))) || '', {
        message: label,
        timeout: soft ? 3000 : undefined,
      })
      .not.toBe('')
      .then(() => true, () => false)
    if (soft && !found) log(`Warning: "${label}" is empty on this report. Continuing.`)
    if (!soft && !found) throw new Error(`"${label}" should have a value`)
  }

  async rejectPageError() {
    await expect(
      this.page.locator('body'),
      'Alert: the page showed "something went wrong" instead of a pass or fail result',
    ).not.toContainText(/something went wrong/i)
  }

  async selectByLabel(label, option, { typed = false } = {}) {
    const page = this.page
    const pattern = option instanceof RegExp ? option : exact(option)
    await page
      .locator('label')
      .filter({ hasText: label })
      .first()
      .locator('..')
      .locator('input:visible, [role="combobox"]')
      .first()
      .click({ force: true })
    await this.pause()
    if (typed) {
      await page.keyboard.type(String(option))
      await this.pause()
    }
    await pickOption(page, [pattern], { maxAttempts: 30, stopWhenStalled: false })
  }

  async expectEmptyFormValidation() {
    const page = this.page
    await page.getByRole('button', { name: /^New Report$/ }).click()
    await expect(page).toHaveURL(/\/generate-report/, { timeout: 20000 })
    await this.generate()
    await expect(page).toHaveURL(/\/generate-report/)
    await expect(page.getByPlaceholder(/^Report name$/i), 'report name highlight').toHaveClass(/red/)
  }

  async generate() {
    await hideCornerWidgets(this.page)
    const button = this.page.getByRole('button', { name: /^Generate$/ })
    await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(button).toBeEnabled()
    await button.click()
  }
}
