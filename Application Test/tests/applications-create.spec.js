import { faker } from '@faker-js/faker'
import { test, expect } from '../../common/test.js'
import { log } from '../../common/dom.js'
import LoginPage from '../pages/LoginPage.js'
import DashboardPage from '../pages/DashboardPage.js'
import ApplicationsPage from '../pages/ApplicationsPage.js'
import { OAUTH_APP_DETAILS, OAUTH_APPS, waitForApi } from '../support/network.js'

const READ_SCOPES = [
  'pactvera.configuration.read',
  'pactvera.request.read',
  'pactvera.document.read',
  'pactvera.form.read',
  'pactvera.template.read',
  'pactvera.party.read',
]

const WRITE_SCOPES = [
  'pactvera.create.write',
  'pactvera.document.write',
  'pactvera.form.write',
]

const SCOPE_SWITCHES = [
  { name: 'Toggle Pactvera Party Read', index: 0, scope: 'pactvera.configuration.read' },
  { name: 'Toggle Pactvera Request Read', index: 0, scope: 'pactvera.request.read' },
  { name: 'Toggle Pactvera Create Write', index: 0, scope: 'pactvera.create.write' },
  { name: 'Toggle Pactvera Document Read', index: 0, scope: 'pactvera.document.read' },
  { name: 'Toggle Pactvera Document Write', index: 0, scope: 'pactvera.document.write' },
  { name: 'Toggle Pactvera Form Read', index: 0, scope: 'pactvera.form.read' },
  { name: 'Toggle Pactvera Form Write', index: 0, scope: 'pactvera.form.write' },
  { name: 'Toggle Pactvera Template Read', index: 0, scope: 'pactvera.template.read' },
  { name: 'Toggle Pactvera Party Read', index: 1, scope: 'pactvera.party.read' },
]

const randomAppName = () => `${faker.company.name()} ${faker.string.alphanumeric(4)}`

const savedScopes = (body) => (body.credential?.clientScopes || []).map((item) => ({
  scope: item.scope.scope,
  isRequired: item.isRequired,
}))

const sorted = (values) => [...values].sort()

const verifyField = (fieldName, expected, actual) => {
  log(`========== ${fieldName} ==========`)
  log(`Expected: ${expected}`)
  log(`Actual:   ${actual}`)
  log(expected === actual ? 'Result: MATCHED' : 'Result: NOT MATCHED')

  expect(actual, fieldName).toBe(expected)
}

const visibleText = (page, text) => page.getByText(text).first()

const setScopeSwitch = async (page, name, turnOn, index = 0) => {
  const toggle = page.getByRole('switch', { name, exact: true }).nth(index)
  const checked = (await toggle.getAttribute('aria-checked')) === 'true'
  if (checked !== turnOn) {
    await toggle.click()
  }
}

const keepOnlyScopes = async (page, scopeNames) => {
  for (const item of SCOPE_SWITCHES) {
    await setScopeSwitch(page, item.name, scopeNames.includes(item.scope), item.index)
  }
}

const markScopeRequired = async (page, name, index = 0) => {
  const handle = await page
    .getByRole('switch', { name, exact: true })
    .nth(index)
    .evaluateHandle((el) => {
      let node = el

      for (let depth = 0; depth < 8 && node; depth += 1) {
        const required = [...node.querySelectorAll('button')]
          .find((button) => button.innerText.trim() === 'Required')
        const switches = node.querySelectorAll('[role="switch"]')

        if (required && switches.length === 1) {
          return required
        }

        node = node.parentElement
      }

      return null
    })
  const required = handle.asElement()
  if (!required) {
    throw new Error(`Required control was not found for ${name}`)
  }
  await required.click()
  await required.dispose()
}

test.describe('Applications Module', () => {
  let dashboardPage
  let applicationsPage

  const openPactveraScopeDialog = async (page, appName, description = 'Scope coverage check.') => {
    await dashboardPage.openApplications()
    await applicationsPage.clickCreateApplication()
    await applicationsPage.clickMachineToMachine()
    await applicationsPage.ClickContinue()
    await applicationsPage.AddAppName(appName)
    await applicationsPage.AddAppDescription(description)
    await applicationsPage.selectPublicVisibility()
    await applicationsPage.InstallationMode()
    await applicationsPage.AddScope()
    await applicationsPage.SelectScope()
    await applicationsPage.ContinueWithScope()
    await expect(visibleText(page, '9 of 9 scopes selected')).toBeVisible()
  }

  const createAndReadScopes = async (page) => {
    await applicationsPage.CallBackURL()
    const detailsResponse = waitForApi(page, 'GET', OAUTH_APP_DETAILS, { timeout: 50000 })
    await applicationsPage.CreateApplication()

    const response = await detailsResponse
    expect(response.status()).toBe(200)
    return savedScopes(await response.json())
  }

  test.beforeEach(async ({ page }) => {
    dashboardPage = new DashboardPage(page)
    applicationsPage = new ApplicationsPage(page)
    await new LoginPage(page).login()
  })

  test('should open application', async ({ page }) => {
    const appData = {
      name: randomAppName(),
      description: `${faker.company.catchPhrase()}. ${faker.company.catchPhrase()}.`,
      type: 'M2M',
      visibility: 'public',
    }

    const NewappData = {
      name2: randomAppName(),
      description2: `${faker.company.catchPhrase()}. ${faker.company.catchPhrase()}.`,
      type: 'M2M',
      visibility: 'public',
    }

    // const appName = faker.company.name()
    // const appDescription = `${faker.company.catchPhrase()}. ${faker.company.catchPhrase()}.`

    await dashboardPage.openApplications()

    await applicationsPage.verifyApplicationsPage()

    await applicationsPage.clickCreateApplication()

    await applicationsPage.TitleVerification()

    await applicationsPage.clickMachineToMachine()

    await applicationsPage.ClickContinue()

    await applicationsPage.VerifySecondTitle()

    await applicationsPage.uploadRandomLogo()

    await applicationsPage.AddAppName(appData.name)

    await applicationsPage.AddAppDescription(appData.description)

    await applicationsPage.selectPublicVisibility()

    await applicationsPage.InstallationMode()

    await applicationsPage.AddScope()

    await applicationsPage.VerifyScopeTitle()

    await applicationsPage.SwitchVerification()

    await applicationsPage.SelectScope()

    await applicationsPage.ContinueWithScope()

    await applicationsPage.VerifyScopeTitle2()

    await applicationsPage.SaveScope()

    await applicationsPage.verifyScopesSaved()

    await applicationsPage.CallBackURL()

    const detailsResponse = waitForApi(page, 'GET', OAUTH_APP_DETAILS, { timeout: 50000 })

    await applicationsPage.CreateApplication()

    {
      const response = await detailsResponse
      expect(response.status()).toBe(200)

      const apiData = await response.json()

      verifyField('Application Name', appData.name, apiData.name)

      verifyField('Application Description', appData.description, apiData.description)

      verifyField('Application Type', appData.type, apiData.type)

      verifyField('Application Visibility', appData.visibility, apiData.visibility)

      // Application name
      expect(apiData.name).toBe(appData.name)

      // Application description
      expect(apiData.description).toBe(appData.description)

      // Application type
      expect(apiData.type).toBe(appData.type)

      // Application visibility
      expect(apiData.visibility).toBe(appData.visibility)

      expect(apiData.credential.clientScopes, 'Saved scopes').toHaveLength(9)
    }

    await applicationsPage.EditApp()

    await applicationsPage.ensureEditScopesSaved()

    await applicationsPage.ReplaceAppName(NewappData.name2)

    const saveApplication = waitForApi(page, /PUT|PATCH|POST/, OAUTH_APPS, { timeout: 50000 })

    await applicationsPage.SaveConfiguration()

    {
      const response = await saveApplication
      expect(response.status()).toBe(200)

      const apiData = await response.json()

      verifyField('Application Name', NewappData.name2, apiData.name)

      expect(apiData.name).toBe(NewappData.name2)
    }

    await applicationsPage.ReplaceAppDescription(NewappData.description2)

    const saveApplicationDescription = waitForApi(page, /PUT|PATCH|POST/, OAUTH_APPS, { timeout: 50000 })

    await applicationsPage.SaveConfiguration()

    {
      const response = await saveApplicationDescription
      expect(response.status()).toBe(200)

      const apiData = await response.json()

      verifyField('Application Description', NewappData.description2, apiData.description)

      expect(apiData.description).toBe(NewappData.description2)
    }

    await applicationsPage.openApplicationsList()
    await applicationsPage.searchApplication(NewappData.name2)
    await applicationsPage.verifyApplicationListed(NewappData.name2)
  })

  test('saves a mixture of read and write scopes', async ({ page }) => {
    const selected = ['pactvera.request.read', 'pactvera.create.write']

    await openPactveraScopeDialog(page, randomAppName())
    await keepOnlyScopes(page, selected)
    await expect(visibleText(page, '2 of 9 scopes selected')).toBeVisible()
    await applicationsPage.SaveScope()

    const scopes = await createAndReadScopes(page)
    expect(sorted(scopes.map((item) => item.scope))).toEqual(sorted(selected))
  })

  test('removes one scope from the full Pactvera set', async ({ page }) => {
    await openPactveraScopeDialog(page, randomAppName())
    await setScopeSwitch(page, 'Toggle Pactvera Create Write', false)
    await expect(visibleText(page, '8 of 9 scopes selected')).toBeVisible()
    await applicationsPage.SaveScope()

    const scopes = await createAndReadScopes(page)
    const names = scopes.map((item) => item.scope)
    expect(names).toHaveLength(8)
    expect(names).not.toContain('pactvera.create.write')
  })

  test('saves a scope as required and leaves the others optional', async ({ page }) => {
    await openPactveraScopeDialog(page, randomAppName())
    await markScopeRequired(page, 'Toggle Pactvera Request Read')
    await expect(visibleText(page, '1 required')).toBeVisible()
    await applicationsPage.SaveScope()

    const scopes = await createAndReadScopes(page)
    const required = scopes.find((item) => item.scope === 'pactvera.request.read')
    expect(required.isRequired).toBe(true)
    scopes
      .filter((item) => item.scope !== 'pactvera.request.read')
      .forEach((item) => expect(item.isRequired).toBe(false))
  })

  test('saves only the six Pactvera read scopes', async ({ page }) => {
    await openPactveraScopeDialog(page, randomAppName())
    await keepOnlyScopes(page, READ_SCOPES)
    await expect(visibleText(page, '6 of 9 scopes selected')).toBeVisible()
    await applicationsPage.SaveScope()

    const scopes = await createAndReadScopes(page)
    expect(sorted(scopes.map((item) => item.scope))).toEqual(sorted(READ_SCOPES))
  })

  test('saves only the three Pactvera write scopes', async ({ page }) => {
    await openPactveraScopeDialog(page, randomAppName())
    await keepOnlyScopes(page, WRITE_SCOPES)
    await expect(visibleText(page, '3 of 9 scopes selected')).toBeVisible()
    await applicationsPage.SaveScope()

    const scopes = await createAndReadScopes(page)
    expect(sorted(scopes.map((item) => item.scope))).toEqual(sorted(WRITE_SCOPES))
  })

  test('saves scopes for Pactvera and KYB', async ({ page }) => {
    const appName = randomAppName()

    await dashboardPage.openApplications()
    await applicationsPage.clickCreateApplication()
    await applicationsPage.clickMachineToMachine()
    await applicationsPage.ClickContinue()
    await applicationsPage.AddAppName(appName)
    await applicationsPage.AddAppDescription('Two product scope check.')
    await applicationsPage.selectPublicVisibility()
    await applicationsPage.InstallationMode()
    await applicationsPage.AddScope()
    await page.getByRole('switch', { name: 'Select Pactvera', exact: true }).click()
    await page.getByRole('switch', { name: 'Select Kyb', exact: true }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()

    await expect(visibleText(page, /Configuring:/)).toBeVisible()
    await applicationsPage.SaveScope()
    await expect(visibleText(page, /across 2 products/)).toBeVisible()
  })

  test('blocks save when every scope is removed', async ({ page }) => {
    await openPactveraScopeDialog(page, randomAppName())
    await page.getByRole('switch', { name: 'Select all Pactvera scopes', exact: true }).click()
    await expect(visibleText(page, '0 of 9 scopes selected')).toBeVisible()
    await applicationsPage.SaveScope()

    await expect(visibleText(page, 'Select at least one scope.')).toBeVisible()
    await expect(page.locator('h2').filter({ hasText: 'Configure scopes' }).first()).toBeVisible()
  })

  test('discards a scope change when Back is clicked', async ({ page }) => {
    await openPactveraScopeDialog(page, randomAppName())
    await setScopeSwitch(page, 'Toggle Pactvera Create Write', false)
    await expect(visibleText(page, '8 of 9 scopes selected')).toBeVisible()

    await page.getByRole('dialog').getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.locator('h2').filter({ hasText: 'Select products' }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(visibleText(page, '9 of 9 scopes selected')).toBeVisible()
  })

  test('keeps an edited scope after the application is reopened', async ({ page }) => {
    const appName = randomAppName()
    const scopeHeading = () => page.locator('h2').filter({ hasText: /Select products|Configure scopes/ }).first()

    await openPactveraScopeDialog(page, appName)
    await applicationsPage.SaveScope()
    await createAndReadScopes(page)

    await applicationsPage.EditApp()
    await page.getByRole('button', { name: /^(Edit Scopes|Add Scopes)$/ }).click()
    await expect(scopeHeading()).toBeVisible()
    if ((await scopeHeading().innerText()).includes('Select products')) {
      await setScopeSwitch(page, 'Select Pactvera', true)
      await page.getByRole('button', { name: 'Continue', exact: true }).click()
    }

    await keepOnlyScopes(page, ['pactvera.request.read'])
    await expect(visibleText(page, '1 of 9 scopes selected')).toBeVisible()
    await applicationsPage.SaveScope()

    const saveApplication = waitForApi(page, /PUT|PATCH/, OAUTH_APPS, { timeout: 50000 })
    await applicationsPage.SaveConfiguration()
    const response = await saveApplication
    const names = savedScopes(await response.json()).map((item) => item.scope)
    expect(sorted(names)).toEqual(['pactvera.request.read'])

    await applicationsPage.openApplicationsList()
    await applicationsPage.searchApplication(appName)
    await page.getByText(appName).first().click()
    await applicationsPage.EditApp()
    await page.getByRole('button', { name: /^(Edit Scopes|Add Scopes)$/ }).click()
    await expect(scopeHeading()).toBeVisible()
    if ((await scopeHeading().innerText()).includes('Select products')) {
      await page.getByRole('button', { name: 'Continue', exact: true }).click()
    }

    await expect(visibleText(page, '1 of 9 scopes selected')).toBeVisible()
  })

  test('shows the created overview and client credentials', async ({ page }) => {
    const appName = randomAppName()
    const description = 'Overview check for the created application.'
    const callbackUrl = 'https://develop-sdk.chainit.online/developer/92212070-fe3d-434e-9076-94fe2280fc26/dashboard'

    await openPactveraScopeDialog(page, appName, description)
    await applicationsPage.SaveScope()
    await createAndReadScopes(page)

    await applicationsPage.verifyCreatedOverview({ name: appName, description, callbackUrl })
    await applicationsPage.verifyClientCredentials()
  })

  test('deletes the application and removes it from the list', async ({ page }) => {
    const appName = randomAppName()

    await openPactveraScopeDialog(page, appName)
    await applicationsPage.SaveScope()
    await createAndReadScopes(page)

    await applicationsPage.deleteApplication()
    await applicationsPage.openApplicationsList()
    await applicationsPage.searchApplication(appName)
    await expect(page.getByText(appName)).toHaveCount(0)
  })

  test('installs the public application in Stark Industries', async ({ page }) => {
    const appName = randomAppName()

    await dashboardPage.ensureOrganization('OceanCare Research Institute')

    await openPactveraScopeDialog(page, appName)
    await applicationsPage.SaveScope()
    await createAndReadScopes(page)

    await dashboardPage.switchToOrganization('Stark Industries')
    await dashboardPage.verifyOrganization('Stark Industries')

    await dashboardPage.openMarketplace()
    await applicationsPage.searchApplication(appName)
    await applicationsPage.openMarketplaceApp(appName)
    await applicationsPage.installMarketplaceApp(appName)

    await dashboardPage.openInstalledApplications()
    await applicationsPage.verifyInstalledApplication(appName)
    await applicationsPage.viewInstalledApplication(appName)
    await applicationsPage.verifyInstalledApplicationDetails(appName)

    await dashboardPage.switchToOrganization('OceanCare Research Institute')
  })
})
