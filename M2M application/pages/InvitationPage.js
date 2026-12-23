import { expect } from '@playwright/test'

export default class InvitationPage {
  constructor(page) {
    this.page = page
  }

  async open() {
    await this.page.goto('/')
    await expect(this.page.getByRole('heading', { name: 'Send a KYC invitation' })).toBeVisible()
  }

  async fillCustomer({ firstName, lastName, email, phone, message, payer, startDate }) {
    await this.page.getByLabel('First name').fill(firstName)
    await this.page.getByLabel('Last name').fill(lastName)
    await this.page.getByLabel('Email address').fill(email)
    await this.page.getByLabel('Mobile number').fill(phone)
    if (message) await this.page.getByLabel('Message').fill(message)
    if (payer) await this.page.getByLabel('Payer').selectOption({ label: payer })
    if (startDate) await this.page.getByLabel('Start date').fill(startDate)
  }

  // The addon tick box in the "Addons" list, e.g. addon('Bank statements').
  addon(label) {
    return this.page.getByRole('checkbox', { name: label, exact: true })
  }

  // The block of settings that appears once an addon is ticked.
  addonCard(label) {
    return this.page.getByRole('group', { name: label, exact: true })
  }

  // With no label this finds the duration select on the page, which is only valid while one addon is ticked.
  duration(addonLabel) {
    const scope = addonLabel ? this.addonCard(addonLabel) : this.page
    return scope.getByRole('combobox', { name: 'Addon duration' })
  }

  reason(addonLabel) {
    const scope = addonLabel ? this.addonCard(addonLabel) : this.page
    return scope.getByLabel('Reason for request')
  }

  async selectAddon(label) {
    await this.addon(label).check()
  }

  async unselectAddon(label) {
    await this.addon(label).uncheck()
  }

  async selectDuration(label, addonLabel) {
    await this.duration(addonLabel).selectOption({ label })
  }

  async fillReason(reason, addonLabel) {
    await this.reason(addonLabel).fill(reason)
  }

  async review() {
    await this.page.getByRole('button', { name: 'Review details' }).click()
  }

  confirmation() {
    return this.page.getByRole('heading', { name: 'Confirm customer details' })
  }

  async back() {
    await this.page.getByRole('button', { name: 'Back' }).click()
  }

  sendButton() {
    return this.page.getByRole('button', { name: /^Send/ })
  }

  /**
   * Answers the local invite API with a fixed reply and counts the calls.
   * Nothing reaches ChainIT while this is active.
   */
  async stubInvite({ status = 201, body, contentType = 'application/json', delayMs = 0 }) {
    const calls = { count: 0 }
    await this.page.route('**/api/kyc/invite', async (route) => {
      calls.count += 1
      if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs))
      await route.fulfill({
        status,
        contentType,
        body: typeof body === 'string' ? body : JSON.stringify(body),
      })
    })
    return calls
  }

  /**
   * Completes the review with a stubbed invite response and returns the JSON
   * the browser posted to the local API.
   */
  async sendAndCapture(invite) {
    let posted
    await this.page.route('**/api/kyc/invite', async (route) => {
      posted = route.request().postDataJSON()
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          invite: {
            status: 'pending',
            inviteCode: 'pw-test-code',
            email: invite.email,
          },
          fieldCheck: ['email', 'firstName', 'lastName', 'phone'].map((field) => ({
            field,
            matches: true,
            sent: invite[field],
            stored: invite[field],
          })),
          addonsSent: posted.addons || [],
          omitted: [],
        }),
      })
    })
    await this.page.getByRole('button', { name: 'Send invitation' }).click()
    await expect(this.page.getByRole('heading', { name: 'Invitation requested' })).toBeVisible()
    await expect(this.page.locator('code')).toHaveText('pw-test-code')
    return posted
  }
}
