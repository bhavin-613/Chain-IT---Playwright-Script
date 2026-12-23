import { expect } from '@playwright/test'
import { gotoStable, loginWithQr } from '../../common/auth.js'
import { currentTarget, projectPath } from '../support/target.js'

export default class AdminLoginPage {
  constructor(page) {
    this.page = page
  }

  async visit(url = currentTarget().scanQrUrl) {
    await this.page.goto(url)
    await this.waitForQr()
  }

  async waitForQr() {
    await expect(this.page.locator('h1').filter({ hasText: 'Scan or Tap the QR Code Login' })).toBeVisible()
    await expect(this.page.locator('body')).not.toContainText('Generating QR code...', { timeout: 60000 })
  }

  async login() {
    const { adminUrl, scanQrUrl, name, orgId, orgName } = currentTarget()
    await loginWithQr(this.page, {
      authDir: projectPath('.auth'),
      key: `admin-portal-${name}`,
      checkUrl: adminUrl,
      loginUrl: scanQrUrl,
      isLoggedIn: (url) => !url.pathname.includes('scan-qr'),
      isLoading: (page) => page.getByRole('heading', { name: 'Welcome to ChainIT' }).isVisible(),
      onLoginPage: () => this.waitForQr(),
    })

    await gotoStable(this.page, adminUrl)
    await expect(this.page).not.toHaveURL(/scan-qr/)
    await this.ensureOrganization(adminUrl, orgId, orgName)
  }

  async ensureOrganization(adminUrl, orgId, orgName) {
    if (!orgName) return
    const page = this.page
    // The header also holds a hidden mobile copy of the org name, so only match the visible one.
    const orgBadge = page.getByText(orgName).filter({ visible: true }).first()
    const onOrgUrl = () => !orgId || page.url().includes(orgId)
    // Wait briefly for the portal's post-login redirect to settle.
    const alreadyInOrg = await orgBadge.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)
    if (alreadyInOrg && onOrgUrl()) return

    // If the portal redirected to Personal Home, navigate to adminUrl or use the top-right account switcher.
    await gotoStable(page, adminUrl)
    const badgeShown = await orgBadge.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false)
    if (badgeShown && onOrgUrl()) return

    const personalSwitcher = page.locator('header, nav, body').getByText(/^Personal$/).first()
    if (await personalSwitcher.isVisible().catch(() => false)) {
      await personalSwitcher.click()
      const orgOption = page.getByText(orgName).filter({ visible: true }).first()
      await expect(orgOption).toBeVisible({ timeout: 10000 })
      await orgOption.click()
    }
    await expect(orgBadge).toBeVisible({ timeout: 20000 })
    if (orgId) await expect(page).toHaveURL(new RegExp(orgId), { timeout: 20000 })
  }

  async loginViaScanQr() {
    await this.login()
  }
}
