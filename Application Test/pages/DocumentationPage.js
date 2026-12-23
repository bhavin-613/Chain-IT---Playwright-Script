import { expect } from '@playwright/test'

export default class DocumentationPage {
  constructor(page) {
    this.page = page
  }

  async verifyDocumentationPage() {
    await expect(this.page.locator('h1').filter({ hasText: 'Overview' }).first()).toBeVisible()
  }
}
