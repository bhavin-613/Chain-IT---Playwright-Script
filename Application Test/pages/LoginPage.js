import { expect } from '@playwright/test'
import { loginWithQr } from '../../common/auth.js'
import { projectPath } from '../support/paths.js'

const QR_CODE_URL = '/developer/auth/qrCode'
const DASHBOARD_URL = '/developer/92212070-fe3d-434e-9076-94fe2280fc26/dashboard'

export default class LoginPage {
  constructor(page) {
    this.page = page
  }

  async visit() {
    await this.page.goto(QR_CODE_URL)
  }

  async waitForLogin() {
    await expect(this.page.locator('h1').filter({ hasText: 'Dashboard' }).first()).toBeVisible({ timeout: 60000 })
  }

  async login() {
    await loginWithQr(this.page, {
      authDir: projectPath('.auth'),
      key: 'sdk-lab',
      checkUrl: DASHBOARD_URL,
      loginUrl: QR_CODE_URL,
      isLoggedIn: (url) => !url.pathname.includes('/auth/'),
      onLoginPage: (page) => expect(page).toHaveURL(/\/developer\/auth\/qrCode/),
    })
    await this.waitForLogin()
  }
}
