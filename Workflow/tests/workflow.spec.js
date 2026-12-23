import { test, expect } from '../../common/test.js'
import { exact, log } from '../../common/dom.js'
import AdminLoginPage from '../pages/AdminLoginPage.js'
import OrganizationPage from '../pages/OrganizationPage.js'
import WorkflowHomePage from '../pages/WorkflowHomePage.js'
import WorkflowBuilderPage from '../pages/WorkflowBuilderPage.js'
import KycCustomerPage from '../pages/KycCustomerPage.js'
import { currentTarget } from '../support/target.js'
import { reserveWorkflowName, saveWorkflow, loadLastCreated } from '../support/workflowRecord.js'

const EMAIL = 'bhavin.thakkar@esparkbizmail.com'
const SCHEDULE_WORKFLOW_NAME = 'Schedule trigger - mail'
const MANUAL_WORKFLOW_NAME = 'Manual trigger - KYC'
const SCHEDULE_OFFSET_MINUTES = 2

function scheduleSoon(offsetMinutes = SCHEDULE_OFFSET_MINUTES) {
  const date = new Date(Date.now() + offsetMinutes * 60 * 1000)
  // Avoid minute === 0 in case the form treats 0 as empty.
  if (date.getMinutes() === 0) date.setMinutes(1)
  const pad = (value) => String(value).padStart(2, '0')
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    hour: String(date.getHours()),
    minute: String(date.getMinutes()),
  }
}

test.describe.configure({ mode: 'serial' })

test.describe('Workflow', () => {
  test.beforeEach(async ({ page }) => {
    const { name, orgName } = currentTarget()
    log(`Environment: ${name} (${orgName})`)
    await new AdminLoginPage(page).login()
    await new OrganizationPage(page).ensureOrganization(orgName)
  })

  test('1. creates and publishes the scheduled KYC workflow', async ({ page }) => {
    const workflowName = reserveWorkflowName(SCHEDULE_WORKFLOW_NAME)
    const schedule = scheduleSoon()
    const home = new WorkflowHomePage(page)
    const builder = new WorkflowBuilderPage(page)

    await home.openFromSidebar()
    await home.openCreatedByMe()
    await home.openFolder()
    await home.clickCreateWorkflow()

    await builder.setName(workflowName)
    await builder.openAddTrigger()
    await builder.expectTriggerNodes()
    await builder.addScheduledExecution(schedule)
    await builder.addKycCustomerVerification({
      firstName: 'Bhavin',
      lastName: 'Thakkar',
      email: EMAIL,
      phone: '9904512340',
      addons: ['PEP Check', 'Criminal Background Check'],
    })
    await builder.addSendEmail({
      email: EMAIL,
      subject: `${workflowName} KYC update`,
      body: 'The KYC verification for this workflow is ready.',
    })

    await builder.keepName(workflowName)
    await builder.saveWorkflow()
    await builder.publish()

    saveWorkflow({
      name: workflowName,
      folder: currentTarget().folderName,
      orgName: currentTarget().orgName,
      email: EMAIL,
      schedule: `${schedule.date} ${schedule.hour.padStart(2, '0')}:${schedule.minute.padStart(2, '0')}`,
    })
    log(`Published workflow "${workflowName}"`)
  })

  test('2. creates manual-trigger conditional workflow, invites KYC customer, and checks first workflow history', async ({ page }) => {
    const home = new WorkflowHomePage(page)
    const builder = new WorkflowBuilderPage(page)
    const kyc = new KycCustomerPage(page)
    const manualName = reserveWorkflowName(MANUAL_WORKFLOW_NAME)

    // Create second workflow: Manual Trigger (KYC Task Completion) -> Conditional -> True (Assign Tasks) / False (Send Email)
    await home.openFromSidebar()
    await home.openCreatedByMe()
    await home.openFolder()
    await home.clickCreateWorkflow()

    await builder.setName(manualName)
    await builder.openAddTrigger()
    await builder.addManualTrigger('KYC Task Completion')
    await builder.addConditional({
      fromNode: 'Manual Trigger',
      variable: 'Status',
      operator: 'EQUALS',
      value: 'Success',
    })
    await builder.addAssignTasksOnTrue({
      taskType: 'KYC',
      userIdVar: 'UserId',
      tasks: ['PEP Check', 'SSN Verification'],
    })
    await builder.addSendEmailOnFalse({
      email: EMAIL,
      subject: 'Automation workflow',
      body: 'Workflow failing message',
    })

    await builder.keepName(manualName)
    await builder.saveWorkflow()
    await builder.publish()
    log(`Published manual workflow "${manualName}"`)

    // Go to KYC > Get Started > Add Customer, fill unique details, select manual workflow, send invitation
    const stamp = String(Date.now()).slice(-4)
    await kyc.openAddCustomer()
    await kyc.inviteCustomer({
      firstName: `Auto${stamp}`,
      lastName: 'Customer',
      email: `bhavin.thakkar+${stamp}@esparkbizmail.com`,
      phone: `990451${stamp}`,
      customMessage: `Automated KYC invitation ${stamp}`,
      workflowName: manualName,
    })
    log(`Sent KYC invitation using "${manualName}"`)

    // Go back to Workflow and check the first scheduled workflow's Execution History, then go back
    const first = loadLastCreated()
    const firstName = first?.name || SCHEDULE_WORKFLOW_NAME
    await home.openFromSidebar()
    await home.openCreatedByMe()
    await home.openFolder()
    await home.switchToListView()
    await expect(page.getByText(exact(firstName)).first()).toBeVisible({ timeout: 20000 })
    await page.getByText(exact(firstName)).first().click()

    await builder.openExecutionHistory()
    await page.waitForTimeout(3000)
    const historyText = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').trim()
    log(`Execution History for "${firstName}": ${historyText.slice(0, 600)}`)
    await page.goBack()
  })
})
