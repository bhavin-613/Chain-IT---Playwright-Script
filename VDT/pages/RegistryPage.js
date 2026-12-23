import { expect } from '@playwright/test'
import { exact, pickOption } from '../../common/dom.js'

export default class RegistryPage {
  constructor(page) {
    this.page = page
  }

  async openRegistryManagement() {
    const page = this.page
    const configuration = page.locator('a, button').filter({ hasText: /^Configuration$/ }).first()
    await configuration.scrollIntoViewIfNeeded()
    await configuration.click()
    const registryLink = page.locator('a').filter({ hasText: /^Registry Management$/ }).first()
    await registryLink.scrollIntoViewIfNeeded()
    await registryLink.click({ force: true })

    await expect(page.getByText('Registry Management').first()).toBeAttached()
    await expect(page.getByRole('button', { name: /Create Registry/i })).toBeAttached()
  }

  async clickCreateRegistry() {
    await this.page.getByRole('button', { name: /Create Registry/i }).click()
    await expect(this.page.getByText(/Primary VDT Builder|VDT Info|New application|Registry/i).first()).toBeAttached()
  }

  async fillVdtInfo(name, description) {
    const page = this.page
    await page
      .locator('label')
      .filter({ hasText: /name/i })
      .first()
      .locator('..')
      .locator('input:visible')
      .first()
      .fill(name)

    await page
      .locator('label')
      .filter({ hasText: /description/i })
      .first()
      .locator('..')
      .locator('textarea:visible, input:visible')
      .first()
      .fill(description)

    await this.clickContinue()
  }

  async selectWhatCategory() {
    const what = this.page.getByText(/^What\b/).first()
    await expect(what).toBeAttached({ timeout: 60000 })
    await what.scrollIntoViewIfNeeded()
    await what.click()
    await expect(this.page.getByRole('button', { name: /Add Field/i })).toBeAttached()
  }

  async addWhatField({ name, description, type }) {
    const page = this.page
    await this.selectWhatCategory()
    const addField = page.getByRole('button', { name: /Add Field/i })
    await addField.scrollIntoViewIfNeeded()
    await addField.click()

    // Headless UI's role="dialog" wrapper has no box of its own, so wait on the visible name field instead.
    const dialog = page.getByRole('dialog').filter({ has: page.getByPlaceholder(/first_name/i) })
    await expect(dialog.getByPlaceholder(/first_name/i)).toBeVisible()
    await dialog.getByPlaceholder(/first_name/i).fill(name)
    await dialog.getByPlaceholder(/optional short description/i).fill(description)

    await this.chooseFieldType(type)

    await dialog.getByRole('button', { name: 'Submit', exact: true }).click()

    await expect(dialog).toHaveCount(0)
    await expect(page.getByText(name).first()).toBeAttached()
  }

  async chooseFieldType(type) {
    const page = this.page
    await page
      .getByRole('dialog')
      .getByText(/^Type/)
      .first()
      .locator('..')
      .locator('button, [role="combobox"], select')
      .first()
      .click()

    const matcher = exact(type)
    const anyOption = page.locator('[role="option"]:visible, [role="listbox"] li:visible, li:visible').filter({ hasText: matcher })
    await expect(anyOption.first()).toBeVisible()
    if ((await page.locator('[role="option"]:visible').count()) > 0) {
      await pickOption(page, [matcher])
      return
    }
    await anyOption.first().click()
  }

  async clickContinue() {
    const button = this.page.locator('[data-test="vdt-wizard-continue"]')
    await button.scrollIntoViewIfNeeded()
    await expect(button).toBeEnabled()
    await button.click({ force: true })
  }

  async verifyReview({ name, description, fields }) {
    const page = this.page
    await expect(page.getByText(name).first()).toBeAttached()
    await expect(page.getByText(description).first()).toBeAttached()
    await page.getByText(/^Attributes$/).first().scrollIntoViewIfNeeded()

    for (const field of fields) {
      const row = page.locator('tr').filter({ hasText: field.name }).first()
      await row.scrollIntoViewIfNeeded()
      await expect(row).toBeAttached()
      await expect(row.getByText(/^What$/i).first()).toBeAttached()
      await expect(row.getByText(new RegExp(field.type, 'i')).first()).toBeAttached()
    }
  }

  async deployVdt() {
    const page = this.page
    const deployResponse = page.waitForResponse(
      (response) => response.request().method() === 'POST' && /registry|vdt/i.test(response.url()),
      { timeout: 60000 },
    )
    const deploy = page.getByRole('button', { name: 'Deploy VDT', exact: true })
    await deploy.scrollIntoViewIfNeeded()
    await deploy.click({ force: true })
    const response = await deployResponse
    expect(response.status()).toBeLessThan(300)
  }
}
