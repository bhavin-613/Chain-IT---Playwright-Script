import { expect } from '@playwright/test'

export default class HostedUiPage {
  constructor(page) {
    this.page = page
  }

  async open(path = '/') {
    await this.page.goto(path)
    // The SDK checks the origin after the page loads, so wait for its requests to finish first.
    await this.page.waitForLoadState('networkidle')
    await expect(this.page.getByRole('heading', { name: 'Hosted UI is not configured' })).toHaveCount(0)
    await expect(this.page.getByText('Origin is not allowed')).toHaveCount(0)
    // Sandbox and other environments show this when the origin is missing from the app's allowlist.
    await expect(this.page.getByRole('heading', { name: 'Origin Not Registered' })).toHaveCount(0)
  }

  heading(name) {
    return this.page.getByRole('heading', { name, exact: true })
  }
}
