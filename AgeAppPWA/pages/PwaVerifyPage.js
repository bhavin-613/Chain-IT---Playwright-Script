import { expect } from '@playwright/test'
import { log } from '../../common/dom.js'

// Manual steps (login, camera scan) can take a while, so these waits are generous.
const MANUAL_STEP_TIMEOUT_MS = 5 * 60 * 1000
const UI_TIMEOUT_MS = 30000
// Stage was still processing Share after 30 seconds, so the result page gets longer.
const OUTCOME_TIMEOUT_MS = 2 * 60 * 1000

export default class PwaVerifyPage {
  constructor(page) {
    this.page = page
  }

  // The "Will be shared" modal is rendered into the Headless UI portal.
  get modal() {
    return this.page.locator('#headlessui-portal-root')
  }

  // Only the visible copy: a strict locator on the heading or Okay can match more than one node.
  get modalHeading() {
    return this.modal.getByText(/^Will be shared$/i).filter({ visible: true }).first()
  }

  get modalOkay() {
    return this.modal.getByRole('button', { name: /^Okay$/i }).filter({ visible: true }).first()
  }

  // Login is manual. Wait for the home screen, then click the manual scan button.
  async startScan() {
    const scanButton = this.page.getByRole('button', { name: /Scan QR Code/i }).first()
    await expect(scanButton, 'PWA home Scan QR Code button (log in manually first)').toBeVisible({ timeout: MANUAL_STEP_TIMEOUT_MS })
    await scanButton.click()
    log('Scan the event QR code with the PWA camera now (5 minute limit).')
  }

  // Consent screen appears once the event QR has been scanned.
  async waitForConsent() {
    await expect(
      this.page.getByText(/wants to read the following from your information/i).first(),
      'consent screen after manual scan',
    ).toBeVisible({ timeout: MANUAL_STEP_TIMEOUT_MS })
  }

  // Clicks "See more" and waits for the modal. The first click can land before the page's handlers attach, so retry.
  async openSharedList() {
    await expect
      .poll(
        async () => {
          if (await this.modalHeading.isVisible().catch(() => false)) return true
          await this.page.getByText(/^See more$/).first().click()
          return this.modalHeading.isVisible().catch(() => false)
        },
        { message: '"Will be shared" modal opened from See more', timeout: UI_TIMEOUT_MS, intervals: [1000] },
      )
      .toBe(true)
  }

  // Reads the full shared list from the open modal. The modal stays open until closeSharedDialog().
  async readSharedAttributes() {
    await this.openSharedList()
    const attributes = (await this.modal.locator('ul li').allInnerTexts())
      .map((text) => text.trim())
      .filter(Boolean)
    log(`PWA shares: ${attributes.join(', ')}`)
    return attributes
  }

  // Shared data must be exactly the attributes the rule asks for: nothing missing, nothing extra.
  assertOnlyRuleAttributes(shared, expected) {
    const missing = expected.filter((attribute) => !shared.includes(attribute))
    const extra = shared.filter((attribute) => !expected.includes(attribute))
    expect(extra, 'attributes shared that the rule does not ask for').toEqual([])
    expect(missing, 'rule attributes missing from the shared data').toEqual([])
  }

  // Called only after the shared list has been checked against the rule.
  async closeSharedDialog() {
    await this.modalOkay.click()
    await expect(this.modalHeading, '"Will be shared" modal closed').toBeHidden({ timeout: UI_TIMEOUT_MS })
  }

  async agreeAndShare() {
    // Clicking the label text ticks the checkbox; Share stays disabled until it is ticked.
    await this.page.getByText(/I agree and wish to proceed/i).first().click()
    const share = this.page.getByRole('button', { name: /^Share$/ })
    await expect(share, 'Share enabled after agreeing').toBeEnabled({ timeout: UI_TIMEOUT_MS })
    await share.click()
  }

  async reject() {
    await this.page.getByRole('button', { name: /^Reject$/ }).click()
  }

  // Approved rule shows "Success!"; a failing rule shows "Failed / Validation failed. Please try again."
  async expectOutcome(scanResult) {
    if (scanResult === 'Rejected') {
      const failed = this.page.getByText(/Validation failed/i).first()
      await expect(failed, 'failed page after Share').toBeVisible({ timeout: OUTCOME_TIMEOUT_MS })
      log(`PWA result page: ${(await failed.innerText()).trim()}`)
      return
    }
    const success = this.page.getByText(/^Success!?$/i).first()
    await expect(success, 'success page after Share').toBeVisible({ timeout: OUTCOME_TIMEOUT_MS })
    log(`PWA success page: ${(await success.innerText()).trim()}`)
  }
}
