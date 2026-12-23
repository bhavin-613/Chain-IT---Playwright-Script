import { expect } from '@playwright/test'
import { exact, findElement } from '../../common/dom.js'

export default class BusinessRulesPage {
  constructor(page) {
    this.page = page
  }

  async openFromSidebar() {
    const page = this.page
    const configuration = page.locator('a, button').filter({ hasText: /^Configuration$/ }).first()
    await configuration.scrollIntoViewIfNeeded({ timeout: 20000 })
    const businessRules = page.locator('a, button').filter({ hasText: /^Business Rules$/ }).first()
    if (!(await businessRules.isVisible())) {
      await configuration.click()
    }
    await businessRules.scrollIntoViewIfNeeded()
    await businessRules.click({ force: true })

    await expect(page).toHaveURL(/\/configuration\/business-rules/, { timeout: 20000 })
    await this.verifyHeading('Product')
    await expect(
      page.getByText('Define and manage business rules to be used in your workflows throughout the platform.'),
    ).toBeVisible()
  }

  async verifyHeading(title) {
    await expect(this.page.getByText(exact(title)).first()).toBeVisible({ timeout: 20000 })
  }

  async openProduct(name) {
    await this.clickFolderCard(name)
    await expect(this.page).toHaveURL(/\/check_in/, { timeout: 20000 })
  }

  async verifyCheckIn() {
    const page = this.page
    await expect(page).toHaveURL(/\/check_in/, { timeout: 30000 })
    await expect(
      page.getByText(
        'Define and manage a set of rules. This will be checked when patrons try to verify their age in your business.',
      ),
    ).toBeVisible({ timeout: 30000 })
    await expect(page.locator('img[alt="Folder"]:visible').first()).toBeVisible({ timeout: 30000 })
  }

  async openFolder(name) {
    const previous = this.page.url()
    await this.clickFolderCard(name)
    await expect.poll(() => this.page.url(), { timeout: 20000 }).not.toBe(previous)
  }

  async clickFolderCard(name) {
    const card = await findElement(
      this.page,
      ({ source, flags }) => {
        const pattern = new RegExp(source, flags)
        return [...document.querySelectorAll('img[alt="Folder"]')].reduce((found, img) => {
          if (found) return found
          let node = img.parentElement
          let matched = null
          while (node && node.querySelectorAll('img[alt="Folder"]').length === 1) {
            const lines = (node.innerText || '')
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
            if (lines.some((line) => pattern.test(line))) matched = node
            node = node.parentElement
          }
          return matched
        }, null)
      },
      { source: exact(name).source, flags: 'i' },
      { timeout: 20000, message: `folder card ${name}` },
    )
    await card.scrollIntoViewIfNeeded()
    await card.click()
  }

  async clickAddRule() {
    const page = this.page
    await page.getByRole('button', { name: /^Add Rule$/ }).click()
    await expect(page).toHaveURL(/\/rule\/add/, { timeout: 20000 })
    await expect(page.getByText(/^Add Rule$/).first()).toBeVisible()
  }
}
