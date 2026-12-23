import { expect } from '@playwright/test'

export default class ApplicationsLabPage {
  constructor(page) {
    this.page = page
  }

  async verifyCreateButton() {
    await expect(this.page.getByRole('button', { name: 'Create Application', exact: true })).toBeVisible()
  }

  async verifyMachineToMachineOption() {
    await expect(this.page.getByRole('button', { name: /Machine-to-Machine \(M2M\)/ })).toBeVisible()
  }

  async verifyDetailsFields() {
    await expect(this.page.getByPlaceholder('My Application', { exact: true })).toBeVisible()

    await expect(
      this.page.getByPlaceholder('A brief description of this application...', { exact: true }),
    ).toBeVisible()

    await expect(this.page.locator('#visibility-mode-public')).toBeAttached()
    await expect(this.page.locator('#installation-mode-auto')).toBeAttached()
  }

  async clearNameAndExpectRequired() {
    await this.page.getByPlaceholder('My Application', { exact: true }).clear()
    await expect(this.page.getByText('Name is required').first()).toBeVisible()
  }
}
