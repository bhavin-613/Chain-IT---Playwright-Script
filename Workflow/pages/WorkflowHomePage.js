import { expect } from '@playwright/test'
import { exact } from '../../common/dom.js'
import { currentTarget } from '../support/target.js'

export default class WorkflowHomePage {
  constructor(page) {
    this.page = page
  }

  /** Configuration > Workflow in the sidebar. */
  async openFromSidebar() {
    const page = this.page
    const configuration = page.locator('a, button').filter({ hasText: /^Configuration$/ }).first()
    await configuration.scrollIntoViewIfNeeded({ timeout: 20000 })

    const visible = await page.evaluate(() =>
      [...document.querySelectorAll('a, button')].some((el) => {
        return /^Workflow$/.test((el.textContent || '').trim()) && window.__pwVisible(el)
      }),
    )
    if (!visible) await configuration.click()

    const workflow = page.locator('a, button').filter({ hasText: /^Workflow$/ }).first()
    await workflow.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await workflow.click({ force: true })
    await this.expectOpen()
  }

  async expectOpen() {
    const { orgId } = currentTarget()
    await expect(this.page).toHaveURL(new RegExp(`/${orgId}/workflow/?$`), { timeout: 20000 })
    await expect(this.page.getByText(exact('System Folders')).first()).toBeVisible()
    await expect(this.page.getByText(exact('Custom Folders')).first()).toBeVisible()
  }

  /** Switches the Workflows main page to the "Custom Folders" tab (where our folder lives). */
  async openCreatedByMe() {
    const tab = this.page.locator('[data-testid="workflow-tab-created-by-me"]').or(this.page.getByRole('button', { name: exact('Custom Folders') })).first()
    await tab.click()
    await expect(this.page.getByText(exact(currentTarget().folderName)).first()).toBeVisible({ timeout: 20000 })
  }

  async openFolder(name = currentTarget().folderName) {
    await this.page.getByText(exact(name)).first().click()
    await expect(this.page).toHaveURL(/\/workflow\/folders\//, { timeout: 20000 })
    await expect(this.page.getByText(exact(name)).first()).toBeVisible()
  }

  /** The folder page opens in folder view. Workflows only show in list view (toggle at the top right). */
  async switchToListView() {
    const listView = this.page.locator('[data-test="list-view"], [data-testid="list-view"]').first()
    await expect(listView).toBeVisible({ timeout: 20000 })
    await listView.click()
  }

  async clickCreateWorkflow() {
    await this.page.getByRole('button', { name: exact('Create Workflow') }).first().click()
    await expect(this.page).toHaveURL(/\/workflow\/add/, { timeout: 20000 })
  }
}