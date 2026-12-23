import { expect } from '@playwright/test'
import { exact, findElement } from '../../common/dom.js'
import { currentTarget } from '../support/target.js'

export default class OrganizationPage {
  constructor(page) {
    this.page = page
  }

  /**
   * Leaves the portal on `orgName`. A saved session can reopen on the personal home,
   * whose top-bar chip says "Personal" instead of the organization name.
   */
  async ensureOrganization(orgName) {
    const page = this.page
    const { orgId } = currentTarget()
    if (page.url().includes(orgId)) return

    // The chip is a clickable label ("Personal" or "Organization"), not a button.
    await page.getByText(/^(Personal|Organization)$/).first().click()
    await this.selectOrganization(orgName)
    await expect(page).toHaveURL(new RegExp(orgId), { timeout: 20000 })
  }

  async selectOrganization(name) {
    const page = this.page
    await expect(page.getByText(/^Switch Account$/).first()).toBeVisible({ timeout: 20000 })
    await expect(page.getByText(/^Current Account$/).first()).toBeVisible()
    await expect(page.getByText(/^Organizations$/).first()).toBeVisible()

    const match = await findElement(
      page,
      (orgName) => {
        const heading = [...document.querySelectorAll('body *')].find((el) => {
          if (!/^Organizations$/.test((el.innerText || '').trim())) return false
          return ![...el.children].some((child) => /^Organizations$/.test((child.innerText || '').trim()))
        })
        if (!heading) return null
        let section = heading.parentElement
        while (section && !((section.innerText || '').includes(orgName) && section.querySelector('input'))) {
          section = section.parentElement
        }
        if (!section) return null
        const matches = [...section.querySelectorAll('*')].filter((el) => {
          const text = (el.innerText || '').trim()
          const childHasName = [...el.children].some((child) => (child.innerText || '').includes(orgName))
          return text === orgName && !childHasName && window.__pwVisible(el)
        })
        return matches[matches.length - 1] || null
      },
      name,
      { message: `organization ${name}` },
    )
    await match.scrollIntoViewIfNeeded()
    await match.click()

    await expect(page.getByText(/^Switch Account$/)).toHaveCount(0)
    await expect(page.getByText(exact(name)).first()).toBeVisible({ timeout: 20000 })
  }
}
