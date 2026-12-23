import { faker } from '@faker-js/faker'
import { test, expect } from '../../common/test.js'
import { log } from '../../common/dom.js'
import SdkLoginPage from '../pages/SdkLoginPage.js'
import DashboardPage from '../pages/DashboardPage.js'
import ApplicationsPage from '../pages/ApplicationPage.js'
import { rememberApplicationCredentials, saveApplicationCredentials } from '../support/credentials.js'
import { currentTarget } from '../support/target.js'

test.describe('Applications Module', () => {
  test.beforeEach(async ({ page }) => {
    log(`Environment: ${currentTarget().name}`)
    await new SdkLoginPage(page).login()
  })

  test('creates an application with the VDT scope and stores its credentials', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)
    const applicationsPage = new ApplicationsPage(page)
    const appData = {
      name: `${faker.company.name()} ${faker.string.alphanumeric(4)}`,
      description: `${faker.company.catchPhrase()}. ${faker.company.catchPhrase()}.`,
      type: 'M2M',
      visibility: 'public',
    }

    if (currentTarget().orgName) {
      await dashboardPage.ensureOrganization(currentTarget().orgName)
    }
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

    await applicationsPage.CallBackURL()

    await rememberApplicationCredentials(page)

    const getApplicationDetails = page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' && /\/dev-portal\/v1\/oauth-apps\/[^/?]+$/.test(response.url()),
      { timeout: 50000 },
    )

    await applicationsPage.CreateApplication()

    const response = await getApplicationDetails
    expect(response.status()).toBe(200)

    const apiData = await response.json()

    expect(apiData.name, 'Application Name').toBe(appData.name)
    expect(apiData.description, 'Application Description').toBe(appData.description)
    expect(apiData.type, 'Application Type').toBe(appData.type)
    expect(apiData.visibility, 'Application Visibility').toBe(appData.visibility)

    await saveApplicationCredentials({
      bodies: [apiData],
      appId: apiData.id,
      appName: apiData.name,
    })
  })
})
