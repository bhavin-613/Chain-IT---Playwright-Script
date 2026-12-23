import { faker } from '@faker-js/faker'
import { test } from '../../common/test.js'
import LoginPage from '../pages/LoginPage.js'
import DashboardPage from '../pages/DashboardPage.js'
import ApplicationsPage from '../pages/ApplicationsPage.js'
import ApplicationsLabPage from '../pages/ApplicationsLabPage.js'

test.describe('Lab - Applications scenarios', () => {
  let applicationsPage
  let applicationsLabPage

  test.beforeEach(async ({ page }) => {
    applicationsPage = new ApplicationsPage(page)
    applicationsLabPage = new ApplicationsLabPage(page)
    await new LoginPage(page).login()
    await new DashboardPage(page).openApplications()
  })

  test('should show the applications list and create action', async () => {
    await applicationsPage.verifyApplicationsPage()
    await applicationsLabPage.verifyCreateButton()
  })

  test('should open the machine-to-machine application form', async () => {
    await applicationsPage.clickCreateApplication()
    await applicationsPage.TitleVerification()
    await applicationsLabPage.verifyMachineToMachineOption()

    await applicationsPage.clickMachineToMachine()
    await applicationsPage.ClickContinue()
    await applicationsPage.VerifySecondTitle()
    await applicationsLabPage.verifyDetailsFields()
  })

  test('should list every product switch on the scope step', async () => {
    const appName = `${faker.company.name()} ${faker.string.alphanumeric(4)}`
    const description = `${faker.company.catchPhrase()}.`

    await applicationsPage.clickCreateApplication()
    await applicationsPage.clickMachineToMachine()
    await applicationsPage.ClickContinue()
    await applicationsPage.AddAppName(appName)
    await applicationsPage.AddAppDescription(description)
    await applicationsPage.selectPublicVisibility()
    await applicationsPage.InstallationMode()

    await applicationsPage.AddScope()
    await applicationsPage.VerifyScopeTitle()
    await applicationsPage.SwitchVerification()
  })

  test('should require a name when the application name is cleared', async () => {
    const appName = `${faker.company.name()} ${faker.string.alphanumeric(4)}`

    await applicationsPage.clickCreateApplication()
    await applicationsPage.clickMachineToMachine()
    await applicationsPage.ClickContinue()
    await applicationsPage.AddAppName(appName)
    await applicationsLabPage.clearNameAndExpectRequired()
  })
})
