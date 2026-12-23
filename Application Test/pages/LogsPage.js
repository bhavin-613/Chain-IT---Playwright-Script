import { expect } from '@playwright/test'

export default class LogsPage {
  constructor(page) {
    this.page = page
  }

  async verifyLogsPage() {
    await expect(this.page.locator('h1').filter({ hasText: 'Logs' }).first()).toBeVisible()
  }
}
