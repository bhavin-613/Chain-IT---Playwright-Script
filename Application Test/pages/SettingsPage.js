import { expect } from '@playwright/test'

export default class SettingsPage {
  constructor(page) {
    this.page = page
  }

  async verifySettingsPage() {
    await expect(this.page.locator('h1').filter({ hasText: 'Settings' }).first()).toBeVisible()
  }
}
