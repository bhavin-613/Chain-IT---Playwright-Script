import { expect } from '@playwright/test'
import { exact, log } from '../../common/dom.js'

export default class KycCustomerPage {
  constructor(page) {
    this.page = page
  }

  /** Sidebar: KYC > Get Started > Add Customer */
  async openAddCustomer() {
    const page = this.page
    const kyc = page.locator('nav button, nav a').filter({ hasText: /^KYC$/ }).first()
    await kyc.scrollIntoViewIfNeeded({ timeout: 20000 })

    const getStarted = page.locator('nav a').filter({ hasText: /^Get Started$/ }).first()
    if (!(await getStarted.isVisible().catch(() => false))) {
      await kyc.click()
      await expect(getStarted).toBeVisible({ timeout: 10000 })
    }
    await getStarted.click()
    await expect(page).toHaveURL(/\/kyc\/get-started/, { timeout: 20000 })

    const addCustomer = page.getByRole('button', { name: /Add Customer/i }).first()
    await expect(addCustomer).toBeVisible({ timeout: 20000 })
    await addCustomer.click()
    await expect(page).toHaveURL(/\/kyc\/customers\/add/, { timeout: 20000 })
  }

  async inviteCustomer({ firstName, lastName, email, phone, customMessage, workflowName }) {
    log(`Inviting KYC customer ${firstName} ${lastName} (${email}) with workflow "${workflowName}"`)
    const page = this.page

    await page.getByPlaceholder(/Enter first name/i).fill(firstName)
    await page.getByPlaceholder(/Enter last name/i).fill(lastName)
    await page.getByPlaceholder(/Enter email address/i).fill(email)

    const phoneInput = page.locator('input[type="tel"], input[placeholder*="phone" i]').first()
    if (await phoneInput.isVisible().catch(() => false)) {
      await phoneInput.fill(phone)
    } else {
      // Fallback: input right after "+1"
      await page.locator('div').filter({ hasText: /^Phone/ }).locator('input').first().fill(phone)
    }

    if (customMessage) {
      await page.getByPlaceholder(/Enter custom message/i).fill(customMessage)
    }

    const radioGroup = page.getByRole('radiogroup')
    await expect(radioGroup).toBeVisible({ timeout: 15000 })
    const workflowOption = radioGroup.getByText(exact(workflowName)).first()
    await expect(workflowOption).toBeVisible({ timeout: 15000 })
    await workflowOption.click()

    const send = page.getByRole('button', { name: /Send Invitation/i }).first()
    await expect(send).toBeEnabled({ timeout: 15000 })
    await send.click()
    await page.waitForTimeout(3000)
  }
}
