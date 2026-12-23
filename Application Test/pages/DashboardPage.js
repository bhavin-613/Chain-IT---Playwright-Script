import { expect } from '@playwright/test'

export default class DashboardPage {
  constructor(page) {
    this.page = page
    this.sidebar = page.locator('.custom-sidebar-wrapper')
  }

  async verifyDashboard() {
    await expect(this.page.locator('h1').filter({ hasText: 'Dashboard' }).first()).toBeVisible()
  }

  async verifySidebar() {
    await this.page.getByRole('button', { name: 'Installations', exact: true }).click()

    await this.page.getByRole('button', { name: 'Alerting', exact: true }).click()

    await expect(this.sidebar.getByText('Dashboard', { exact: true })).toBeVisible()

    await expect(this.sidebar.getByText('Applications', { exact: true })).toBeVisible()

    await expect(this.sidebar.getByText('Marketplace', { exact: true })).toBeVisible()

    await expect(this.sidebar.getByRole('button', { name: 'Installations', exact: true })).toBeVisible()

    await expect(this.sidebar.getByText('Monitor', { exact: true })).toBeVisible()

    await expect(this.sidebar.getByRole('button', { name: 'Alerting', exact: true })).toBeVisible()

    await expect(this.sidebar.getByText('Settings', { exact: true })).toBeVisible()
  }

  // ACTIONS

  async openApplications() {
    await this.page
      .getByRole('button', { name: 'Applications OAuth apps, credentials & branding', exact: true })
      .click()
  }

  async openMonitor() {
    await this.page.getByRole('button', { name: 'Monitor Auth & system logs', exact: true }).click()
  }

  async openSettings() {
    await this.page.getByRole('button', { name: 'Settings API keys & portal security', exact: true }).click()
  }

  async openDocumentation() {
    await this.page.getByRole('button', { name: 'Open docs', exact: true }).click()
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

  async verifyOrganization(orgName) {
    await expect(this.page.locator('button').filter({ hasText: orgName }).first()).toBeVisible()
    await expect(this.organizationButton()).toContainText(orgName)
  }

  async openMarketplace() {
    await this.sidebar.getByText('Marketplace', { exact: true }).click()
  }

  async openInstalledApplications() {
    const item = this.sidebar.getByRole('button', { name: /^Installations$/ })
    if ((await item.getAttribute('aria-expanded')) !== 'true') {
      await item.click()
    }
    await this.sidebar.locator('a[href$="/installations/installations"]').click()
  }

  // RETURN TO DASHBOARD

  async goToDashboard() {
    await this.page.locator('a[href="/developer/92212070-fe3d-434e-9076-94fe2280fc26/dashboard"]').first().click()
  }
}
