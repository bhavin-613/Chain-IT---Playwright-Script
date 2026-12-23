import { expect } from '@playwright/test'
import { gotoStable, loginWithQr } from '../../common/auth.js'
import { currentTarget, projectPath } from '../support/target.js'

export default class AdminLoginPage {
  constructor(page) {
    this.page = page
  }

  async visit() {
    await this.page.goto(currentTarget().adminUrl)
    await this.waitForQr()
  }

  async waitForQr() {
    await expect(this.page.locator('h1').filter({ hasText: 'Scan or Tap the QR Code Login' })).toBeVisible()
    await expect(this.page.getByText('Generating QR code...')).toHaveCount(0, { timeout: 60000 })
  }

  async login() {
    const { adminUrl, name } = currentTarget()
    await loginWithQr(this.page, {
      authDir: projectPath('.auth'),
      key: `admin-portal-${name}`,
      checkUrl: adminUrl,
      loginUrl: adminUrl,
      isLoggedIn: (url) => !url.pathname.includes('scan-qr'),
      isLoading: (page) => page.getByRole('heading', { name: 'Welcome to ChainIT' }).isVisible(),
      onLoginPage: () => this.waitForQr(),
    })

    await gotoStable(this.page, adminUrl)
    await expect.poll(() => new URL(this.page.url()).pathname).not.toContain('scan-qr')
  }
}
