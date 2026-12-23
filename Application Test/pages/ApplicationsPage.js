import { expect } from '@playwright/test'
import { projectPath } from '../support/paths.js'
import { AUTO_INSTALLATION, waitForApi } from '../support/network.js'

const LOGOS = [
  'fixtures/Logo/images.jpg',
  'fixtures/Logo/images.png',
  'fixtures/Logo/images (1).jpg',
  'fixtures/Logo/images (1).png',
  'fixtures/Logo/images (2).jpg',
  'fixtures/Logo/images (2).png',
  'fixtures/Logo/images (3).jpg',
  'fixtures/Logo/images (3).png',
  'fixtures/Logo/images (4).jpg',
  'fixtures/Logo/images (4).png',
  'fixtures/Logo/images (5).jpg',
  'fixtures/Logo/images (5).png',
  'fixtures/Logo/images (6).jpg',
]

const CALLBACK_URL = 'https://develop-sdk.chainit.online/developer/92212070-fe3d-434e-9076-94fe2280fc26/dashboard'

const INSTALL_COORDS = { latitude: 23.0671, longitude: 72.5657, accuracy: 1 }

// Runs inside the page: answers getCurrentPosition with a fixed position.
function stubGeolocation(coords) {
  navigator.geolocation.getCurrentPosition = (success) => {
    success({ coords })
  }
}

export default class ApplicationsPage {
  constructor(page) {
    this.page = page
  }

  nameInput() {
    return this.page.getByPlaceholder('My Application', { exact: true })
  }

  descriptionInput() {
    return this.page.getByPlaceholder('A brief description of this application...', { exact: true })
  }

  async verifyApplicationsPage() {
    await expect(this.page.locator('h1').filter({ hasText: 'Applications' }).first()).toBeVisible()
  }

  async clickCreateApplication() {
    await this.page.getByRole('button', { name: 'Create Application', exact: true }).click()
  }

  async TitleVerification() {
    await expect(this.page.locator('h1').filter({ hasText: 'Create Application' }).first()).toBeVisible()
  }

  async clickMachineToMachine() {
    await this.page.getByRole('button', { name: /Machine-to-Machine \(M2M\)/ }).click()
  }

  async ClickContinue() {
    await this.page.getByRole('button', { name: 'Continue', exact: true }).click()
  }

  async VerifySecondTitle() {
    await expect(this.page.locator('h2').filter({ hasText: 'New Application' }).first()).toBeVisible()
  }

  async uploadRandomLogo() {
    const randomLogo = LOGOS[Math.floor(Math.random() * LOGOS.length)]

    await this.page.locator('input[type="file"]').first().setInputFiles(projectPath(randomLogo))
  }

  async AddAppName(appName) {
    await this.nameInput().fill(appName)
  }

  async AddAppDescription(appDescription) {
    await this.descriptionInput().fill(appDescription)
  }

  async selectPublicVisibility() {
    await this.page.locator('#visibility-mode-public').click()
  }

  async InstallationMode() {
    await this.page.locator('#installation-mode-auto').click()
  }

  async AddScope() {
    await this.page.getByRole('button', { name: 'Add Scopes', exact: true }).click()
  }

  async VerifyScopeTitle() {
    await expect(this.page.locator('h2').filter({ hasText: 'Select products' }).first()).toBeVisible()
  }

  async SwitchVerification() {
    for (const name of [
      'Select Pactvera',
      'Select Kyb',
      'Select Kyc',
      'Select Mint',
      'Select Product',
      'Select File',
      'Select Employee',
      'Select Vdt',
    ]) {
      await expect(this.page.getByRole('switch', { name, exact: true })).toBeVisible()
    }
  }

  async SelectScope() {
    await this.page.getByRole('switch', { name: 'Select Pactvera', exact: true }).click()
  }

  async ContinueWithScope() {
    await this.page.getByRole('button', { name: 'Continue', exact: true }).click()
  }

  async VerifyScopeTitle2() {
    await expect(this.page.locator('h2').filter({ hasText: 'Configure scopes' }).first()).toBeVisible()

    const dialog = this.page.getByRole('dialog')
    await expect(dialog.getByText('Configuring:').first()).toBeVisible()
    await expect(dialog.getByText('Pactvera').first()).toBeVisible()
  }

  async SaveScope() {
    await this.page.getByRole('button', { name: 'Save scopes', exact: true }).click()
  }

  async verifyScopesSaved() {
    await expect(this.page.getByText('9 scopes selected across 1 product').first()).toBeVisible()
    await expect(this.page.getByText('At least one scope is required')).toHaveCount(0)
  }

  async ensureEditScopesSaved() {
    await this.page.getByRole('button', { name: /^(Edit Scopes|Add Scopes)$/ }).click()

    const heading = this.page.locator('h2').filter({ hasText: /Select products|Configure scopes/ }).first()
    await expect(heading).toBeVisible()
    const onProductStep = ((await heading.innerText()) || '').includes('Select products')

    if (onProductStep) {
      const pactvera = this.page.getByRole('switch', { name: 'Select Pactvera', exact: true })
      if ((await pactvera.getAttribute('aria-checked')) !== 'true') {
        await pactvera.click()
      }
      await this.page.getByRole('button', { name: 'Continue', exact: true }).click()
    }

    const selectAll = this.page.getByRole('switch', { name: 'Select all Pactvera scopes', exact: true })
    if ((await selectAll.getAttribute('aria-checked')) !== 'true') {
      await selectAll.click()
    }

    await expect(this.page.getByText('9 of 9 scopes selected').first()).toBeVisible()
    await this.page.getByRole('button', { name: 'Save scopes', exact: true }).click()
    await expect(this.page.getByText('9 scopes selected across 1 product').first()).toBeVisible()
    await expect(this.page.getByText('At least one scope is required')).toHaveCount(0)
  }

  async CallBackURL() {
    await this.page.getByPlaceholder('https://app.com/callback', { exact: true }).fill(CALLBACK_URL)
  }

  async CreateApplication() {
    await this.page.getByRole('button', { name: 'Create Application', exact: true }).click()
  }

  async VerifyAppTitle(appName) {
    await expect(this.page.locator('h2').filter({ hasText: appName }).first()).toBeVisible()
  }

  //======================================================

  async verifyCreatedOverview({ name, description, callbackUrl }) {
    await expect(this.page.getByText('Application Overview').first()).toBeVisible({ timeout: 20000 })

    const pageText = ((await this.page.locator('body').textContent()) || '').replace(/\s+/g, ' ')

    expect(pageText).toContain(`Application Name${name}`)
    expect(pageText).toContain('Application TypeM2M App')
    expect(pageText).toContain('VisibilityPublic')
    expect(pageText).toContain('Installation ModeAuto')
    expect(pageText).toContain(`Registered Callback URL${callbackUrl}`)
    expect(pageText).toContain(`Description${description}`)
  }

  async verifyClientCredentials() {
    await expect(this.page.getByText('Client ID').first()).toBeVisible()
    await expect(this.page.getByText('Client Secret').first()).toBeVisible()
    await expect(this.page.getByRole('button', { name: 'Reveal', exact: true })).toBeVisible()
    await expect(this.page.getByText('••••').first()).toBeVisible()
  }

  async deleteApplication() {
    await this.page.getByRole('button', { name: /^Delete$/ }).click({ force: true })
    await expect(
      this.page.getByText('You are about to permanently delete this application').first(),
    ).toBeVisible()
    await this.page.getByRole('button', { name: /^Delete$/ }).last().click()
  }

  async EditApp() {
    await this.page.getByRole('button', { name: 'Edit', exact: true }).click({ force: true })
  }

  async EditAppName(appName2) {
    await this.nameInput().click()

    await expect(this.page.getByText('Name is required').first()).toBeVisible()

    await this.nameInput().pressSequentially(appName2)
  }

  async ReplaceAppName(appName) {
    await this.nameInput().fill(appName)
  }

  async ReplaceAppDescription(appDescription) {
    await this.descriptionInput().fill(appDescription)
  }

  async SaveConfiguration() {
    await this.page.getByRole('button', { name: 'Save Configuration', exact: true }).click()
  }

  async openApplicationsList() {
    await this.page.locator('.custom-sidebar-wrapper').getByText('Applications', { exact: true }).click()

    await expect(this.page.locator('h1').filter({ hasText: 'Applications' }).first()).toBeAttached()
  }

  async searchApplication(appName) {
    await this.page.getByPlaceholder(/search/i).fill(appName)
  }

  async verifyApplicationListed(appName) {
    await expect(this.page.getByText(appName).first()).toBeVisible()
  }

  async openMarketplaceApp(appName) {
    const title = this.page.locator('h3').filter({ hasText: appName }).first()
    await expect(title).toBeVisible()
    await title.click()
    await expect(this.page.locator('h3').filter({ hasText: appName }).first()).toBeVisible()
  }

  async installMarketplaceApp(appName) {
    await this.page.context().grantPermissions(['geolocation'])
    await this.page.addInitScript(stubGeolocation, INSTALL_COORDS)
    await this.page.evaluate(stubGeolocation, INSTALL_COORDS)

    const card = this.page
      .locator('h3')
      .filter({ hasText: appName })
      .first()
      .locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " rounded-xl ")][1]')
    await card.getByRole('button', { name: /^Install$/ }).click()

    const dialog = this.page.locator('[role="dialog"]')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(appName).first()).toBeVisible()

    await expect
      .poll(async () => (await dialog.textContent()) || '', { timeout: 15000 })
      .not.toContain('Loading permissions')
    await expect.poll(async () => (await dialog.textContent()) || '', { timeout: 15000 }).toMatch(/Pactvera|Scopes/)

    const installResponse = waitForApi(this.page, 'POST', AUTO_INSTALLATION, { timeout: 20000 })
    await this.page.locator('[data-test="button-install-application"]').click()
    expect((await installResponse).status()).toBe(201)
    await expect(this.page.locator('[data-test="button-install-application"]')).toHaveCount(0)
  }

  async verifyInstalledApplication(appName) {
    await expect(this.page.locator('h1').filter({ hasText: 'Installations' }).first()).toBeVisible()
    await expect(this.page.locator('table').first()).toBeVisible()
    await this.searchApplication(appName)
    const row = this.page.locator('tr').filter({ hasText: appName }).first()
    await expect
      .poll(async () => ((await row.textContent().catch(() => '')) || '').toLowerCase(), { timeout: 15000 })
      .toContain('active')
  }

  async viewInstalledApplication(appName) {
    const row = this.page.locator('tr').filter({ hasText: appName }).first()
    await expect(row).toBeVisible({ timeout: 15000 })
    await row.locator('button[aria-haspopup="menu"]').click()
    const view = this.page.locator('[data-test="button-view"]')
    await expect(view).toBeVisible()
    await view.click()
    await expect(this.page.getByText(/about this application/i).first()).toBeVisible()
  }

  async verifyInstalledApplicationDetails(appName) {
    const installedOn = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    const scopeCodes = [
      'CONFIGURATION.READ',
      'REQUEST.READ',
      'CREATE.WRITE',
      'DOCUMENT.READ',
      'DOCUMENT.WRITE',
      'FORM.READ',
      'FORM.WRITE',
      'TEMPLATE.READ',
      'PARTY.READ',
    ]

    const about = this.page.getByText(/about this application/i).first()
    await expect(about).toBeVisible()
    const panelText = await about.evaluate((el, name) => {
      for (let node = el.parentElement; node; node = node.parentElement) {
        if (node.innerText && node.innerText.includes(name) && node.innerText.includes('Uninstall')) {
          return node.innerText
        }
      }
      return ''
    }, appName)
    const text = panelText.replace(/\s+/g, ' ')

    expect(text).toContain(appName)
    expect(text).toContain(`${appName} has been granted delegated access`)
    expect(text).toContain('OceanCare Research Institute')
    expect(text.toLowerCase()).toContain('active')
    expect(text).toContain(installedOn)
    expect(text).toMatch(/1\s*Resources/)
    expect(text).toMatch(/9\s*Permissions/)
    expect(text.toLowerCase()).toContain('pactvera')
    for (const code of scopeCodes) {
      expect(text).toContain(code)
    }
  }
}
