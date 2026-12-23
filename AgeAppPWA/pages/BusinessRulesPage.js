import { expect } from '@playwright/test'
import { exact, findElement } from '../../common/dom.js'

function pathWithSearch(url) {
  const { pathname, search } = new URL(url)
  return `${pathname}${search}`
}

export default class BusinessRulesPage {
  constructor(page) {
    this.page = page
  }

  async openFromSidebar() {
    const page = this.page
    const configuration = page.locator('a, button').filter({ hasText: /^Configuration$/ }).first()
    await configuration.scrollIntoViewIfNeeded({ timeout: 20000 })
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll('a, button')].some((el) => {
        return /^Business Rules$/.test((el.textContent || '').trim()) && window.__pwVisible(el)
      }),
    )
    if (!visible) {
      await configuration.click()
    }

    const businessRules = page.locator('a, button').filter({ hasText: /^Business Rules$/ }).first()
    await businessRules.evaluate((el) => el.scrollIntoView({ block: 'center' }))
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
    await expect(this.page).toHaveURL(/\/age_app/, { timeout: 20000 })
  }

  async verifyAgeApp() {
    const page = this.page
    await expect(page).toHaveURL(/\/age_app/)
    await expect(
      page.getByText(
        'Define and manage a set of rules. This will be checked when patrons try to verify their age in your business.',
      ),
    ).toBeVisible()
    await expect.poll(() => page.locator('img[alt="Folder"]:visible').count()).toBeGreaterThan(0)
  }

  async openFolder(name) {
    const previous = pathWithSearch(this.page.url())
    await this.clickFolderCard(name)
    await expect.poll(() => pathWithSearch(this.page.url()), { timeout: 20000 }).not.toBe(previous)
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
    // An empty folder shows "Add New Rule" instead of "Add Rule".
    const button = page.getByRole('button', { name: /^Add (New )?Rule$/ }).first()
    await button.scrollIntoViewIfNeeded()
    await button.click()
    await expect(page).toHaveURL(/\/rule\/add/, { timeout: 20000 })
    await expect(page.getByText(/^Add Rule$/).first()).toBeVisible()
  }
}
