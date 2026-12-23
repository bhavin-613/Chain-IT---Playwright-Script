import { expect } from '@playwright/test'
import { currentTarget, projectPath } from '../support/target.js'

export default class ApplicationsPage {
  constructor(page) {
    this.page = page
  }

  async verifyApplicationsPage() {
    await expect(this.page.locator('h1').filter({ hasText: 'Applications' }).first()).toBeVisible()
  }

  async clickCreateApplication() {
    await this.page.getByRole('button', { name: 'Create Application', exact: true }).click()
  }

  async TitleVerification() {
    await expect(this.page.locator('h1').filter({ hasText: 'Create Application' }).first()).toBeVisible()
  }

  async clickMachineToMachine() {
    await this.page.getByRole('button', { name: /Machine-to-Machine \(M2M\)/ }).click()
  }

  async ClickContinue() {
    await this.page.getByRole('button', { name: 'Continue', exact: true }).click()
  }

  async VerifySecondTitle() {
    await expect(this.page.locator('h2').filter({ hasText: /New application/i }).first()).toBeAttached()
  }

  async uploadRandomLogo() {
    await this.page.locator('input[type="file"]').first().setInputFiles(projectPath('fixtures/Logo/logo.png'))
  }

  async AddAppName(appName) {
    const input = this.page.getByPlaceholder('My Application', { exact: true })
    await expect(input).toBeVisible()
    await input.fill(appName)
  }

  async AddAppDescription(appDescription) {
    const input = this.page.getByPlaceholder('A brief description of this application...', { exact: true })
    await expect(input).toBeVisible()
    await input.fill(appDescription)
  }

  async selectPublicVisibility() {
    const option = this.page.locator('#visibility-mode-public')
    await expect(option).toBeVisible()
    await option.click()
  }

  async InstallationMode() {
    await this.page.locator('#installation-mode-auto').click()
  }

  async AddScope() {
    await this.page.getByRole('button', { name: 'Add Scopes', exact: true }).click()
  }

  async VerifyScopeTitle() {
    await expect(this.page.locator('h2').filter({ hasText: 'Select products' }).first()).toBeVisible()
  }

  async SwitchVerification() {
    for (const name of ['Select Pactvera', 'Select Kyb', 'Select Kyc', 'Select Mint', 'Select Product', 'Select File', 'Select Employee', 'Select Vdt']) {
      const toggle = this.page.getByRole('switch', { name, exact: true })
      await toggle.scrollIntoViewIfNeeded()
      await expect(toggle).toBeAttached()
    }
  }

  async SelectScope() {
    const toggle = this.page.getByRole('switch', { name: 'Select Vdt', exact: true })
    await toggle.scrollIntoViewIfNeeded()
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await toggle.click({ force: true })
    await expect(toggle).toHaveAttribute('aria-checked', 'true')

    await expect(this.page.getByText(/1 product selected/i).first()).toBeVisible()
  }

  async ContinueWithScope() {
    await this.page.getByRole('button', { name: 'Continue', exact: true }).click()
  }

  async VerifyScopeTitle2() {
    await expect(this.page.locator('h2').filter({ hasText: 'Configure scopes' }).first()).toBeVisible()

    const dialog = this.page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Configuring:').first()).toBeVisible()
    await expect(dialog.getByText(/vdt/i).first()).toBeVisible()
  }

  async SaveScope() {
    const save = this.page.getByRole('button', { name: 'Save scopes', exact: true })
    await expect(save).toBeVisible()
    await expect(save).toBeEnabled()
    await save.click()

    await expect(this.page.getByRole('button', { name: 'Edit Scopes', exact: true })).toBeVisible({ timeout: 30000 })
  }

  async CallBackURL() {
    const input = this.page.getByPlaceholder('https://app.com/callback', { exact: true })
    await expect(input).toBeVisible()
    await input.fill(currentTarget().callbackUrl)
  }

  async CreateApplication() {
    const create = this.page.getByRole('button', { name: 'Create Application', exact: true })
    await expect(create).toBeVisible()
    await expect(create).toBeEnabled()
    await create.click()
  }
}
