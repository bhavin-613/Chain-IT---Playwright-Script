import { expect } from '@playwright/test'
import { loginWithQr } from '../../common/auth.js'
import { currentTarget, projectPath } from '../support/target.js'

const DEVELOPER_URL = /\/developer\/[0-9a-f-]{36}/i

export default class SdkLoginPage {
  constructor(page) {
    this.page = page
  }

  async visit() {
    await this.page.goto('/developer')
    await this.waitForQr()
  }

  async waitForQr() {
    await expect(this.page.locator('h1').filter({ hasText: 'Scan or Tap the QR Code Login' })).toBeVisible()
    await expect(this.page.getByText('Generating QR code...')).toHaveCount(0, { timeout: 60000 })
  }

  async login() {
    await loginWithQr(this.page, {
      authDir: projectPath('.auth'),
      key: `sdk-developer-${currentTarget().name}`,
      checkUrl: '/developer',
      loginUrl: '/developer',
      isLoggedIn: (url) => DEVELOPER_URL.test(url.href),
      onLoginPage: () => this.waitForQr(),
    })

    await this.page.goto('/developer')
    await expect(this.page).toHaveURL(DEVELOPER_URL)
  }
}
