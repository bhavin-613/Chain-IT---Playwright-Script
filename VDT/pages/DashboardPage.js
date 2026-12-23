import { expect } from '@playwright/test'

export default class DashboardPage {
  constructor(page) {
    this.page = page
  }

  organizationButton() {
    return this.page.locator('button').filter({ hasText: 'Organization' }).first()
  }

  async openOrganizationMenu() {
    await this.organizationButton().click()
    await expect(this.page.getByText('Switch Account').first()).toBeVisible()
  }

  async switchToOrganization(orgName) {
    await this.openOrganizationMenu()
    await this.page.getByText(orgName).first().click()
    await expect(this.page.locator('button').filter({ hasText: orgName }).first()).toBeVisible()
  }

  async ensureOrganization(orgName) {
    const button = this.organizationButton()
    await expect(button).toBeVisible()
    const text = (await button.textContent()) || ''
    if (!text.includes(orgName)) {
      await this.switchToOrganization(orgName)
    }
  }

  async openApplications() {
    const link = this.page.locator('a, button').filter({ hasText: /^Applications$/ }).first()
    await expect(link).toBeVisible()
    await link.click()
  }
}
