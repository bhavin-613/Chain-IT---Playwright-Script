import { expect } from '@playwright/test'
import { currentTarget } from '../support/target.js'

export default class CheckInPage {
  constructor(page) {
    this.page = page
  }

  async selectOrg(orgName = currentTarget().orgName) {
    const page = this.page
    const search = page.getByPlaceholder('Search', { exact: true })
    await search.click()
    await search.pressSequentially(orgName)
    const button = page.locator('button').filter({ hasText: orgName }).first()
    await expect(button).toBeVisible()
    await button.click()
  }

  async openCheckIn() {
    const page = this.page
    const sidebar = page.locator('button').filter({ hasText: /^Open sidebar$/i }).first()
    await expect(sidebar).toBeVisible()
    await sidebar.click()
    const checkIn = page.locator('button').filter({ hasText: /^CheckIN$/i }).first()
    await expect(checkIn).toBeVisible()
    await checkIn.click()
    await page.locator(`a[href="/${currentTarget().orgId}/checkIn/verify"]`).click()
    await expect(page).toHaveURL(/\/checkIn\/verify/, { timeout: 20000 })
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('h1').first()).toContainText('Events')
  }

  async createEvent(event) {
    const page = this.page
    await page.getByRole('button', { name: 'Add Event' }).click()
    await expect(page.locator('h1').first()).toContainText('Add Event')

    const name = page.getByPlaceholder('Enter event name')
    await name.click()
    await name.pressSequentially(event.name)
    await expect(name).toHaveValue(event.name)

    const description = page.getByPlaceholder('Enter event description')
    await description.click()
    await description.pressSequentially(event.description)
    await expect(description).toHaveValue(event.description)

    const dates = page.locator('input[placeholder="MM/DD/YYYY"]')
    for (const [index, value] of [event.startDate, event.endDate].entries()) {
      const input = dates.nth(index)
      await expect(input).toBeVisible()
      await input.fill('')
      await input.pressSequentially(value)
      await expect(input).toHaveValue(value)
    }
  }

  formatDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${month}/${day}/${date.getFullYear()}`
  }
}
