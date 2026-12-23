import { faker } from '@faker-js/faker'
import { expect, test } from '../../common/test.js'
import { log, pageTextWithValues } from '../../common/dom.js'
import AdminLoginPage from '../pages/AdminLoginPage.js'
import BusinessRulesPage from '../pages/BusinessRulesPage.js'
import AddRulePage from '../pages/AddRulePage.js'
import CheckInEventPage from '../pages/CheckInEventPage.js'
import CheckInReportsPage from '../pages/CheckInReportsPage.js'
import { saveCheckInRules } from '../support/checkInRule.js'
import { writeCheckInReport } from '../support/checkInReport.js'
import { currentTarget } from '../support/target.js'

const PRODUCT = 'CheckIN'
const FOLDER = 'QA Automation'

// The true rule matches the checked-in person: Marisa Bernheiser, BeingID Level 5.
// CheckIN has no name attribute (dev lists 17 attributes, none for name), so the match is on age, sex, level and zip.
// Root holds age and sex. BeingID Level and Home Zip Code sit together in the group opened after those.
// Home Country and Home City are not used: their dropdowns only return US data in dev.
const TRUE_GROUPS = [
  [
    { attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '18', valueKind: 'option' },
    { attribute: 'Sex', operator: 'Contains', comparisonType: 'Static Value', value: 'Male', valueKind: 'auto' },
  ],
  [
    { attribute: 'BeingID Level', operator: 'Equals', comparisonType: 'Static Value', value: 'Level 5', valueKind: 'option' },
    { attribute: 'Home Zip Code', operator: 'Contains', comparisonType: 'Static Value', value: '380001', valueKind: 'text' },
  ],
]

// Same attributes, values that do not match the checked-in person.
const FAKE_GROUPS = [
  [
    { attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '60', valueKind: 'option' },
    { attribute: 'Sex', operator: 'Contains', comparisonType: 'Static Value', value: 'Female', valueKind: 'auto' },
  ],
  [
    { attribute: 'BeingID Level', operator: 'Greater Than', comparisonType: 'Static Value', value: 'Level 7', valueKind: 'option' },
    { attribute: 'Home Zip Code', operator: 'Contains', comparisonType: 'Static Value', value: '10001', valueKind: 'text' },
  ],
]

const createdRules = []
const completedFlows = []

function pages(page) {
  return {
    login: new AdminLoginPage(page),
    rules: new BusinessRulesPage(page),
    addRule: new AddRulePage(page),
    events: new CheckInEventPage(page),
    reports: new CheckInReportsPage(page),
  }
}

async function openQaAutomation({ rules }) {
  await rules.openFromSidebar()
  await rules.openProduct(PRODUCT)
  await rules.verifyCheckIn()
  await rules.openFolder(FOLDER)
}

async function createRule(page, { namePrefix, groups }) {
  const ui = pages(page)
  const suffix = faker.string.alphanumeric(6).toLowerCase()
  const rule = {
    name: `${namePrefix} ${suffix}`,
    description: `${namePrefix} verification ${suffix}`,
    product: PRODUCT,
    folder: FOLDER,
    orgName: currentTarget().orgName,
    groups,
  }

  await openQaAutomation(ui)
  await ui.rules.clickAddRule()

  await ui.addRule.verifySelectedFolder(FOLDER)
  await ui.addRule.fillDetails(rule.name, rule.description)
  await ui.addRule.buildRule(rule.groups)

  await expect
    .poll(async () => {
      const text = await pageTextWithValues(page)
      const missing = groups.flat().filter((condition) => !text.includes(condition.value))
      return { missing: missing.map((condition) => condition.attribute), groups: (text.match(/Group Level-2/g) || []).length > 0 }
    })
    .toEqual({ missing: [], groups: true })

  await ui.addRule.publish(rule.name)
  createdRules.push(rule)
  saveCheckInRules(createdRules)
  log(`Published CheckIN rule: ${rule.name}`)
  return rule
}

async function createEvent(page, { rule, title, expectedScan, expectedReport }) {
  const ui = pages(page)
  const start = new Date()
  const end = new Date(start)
  end.setDate(start.getDate() + 3)
  const reportStart = new Date(start)
  reportStart.setDate(start.getDate() - 1)
  const reportEnd = new Date(end)
  reportEnd.setDate(end.getDate() + 1)
  const event = {
    name: `${rule.name} Event`,
    description: `In-person check-in for ${rule.name}`,
    folder: FOLDER,
    ruleName: rule.name,
    startDate: CheckInEventPage.formatDate(start),
    endDate: CheckInEventPage.formatDate(end),
  }

  await ui.events.create(event)
  rule.eventName = event.name
  saveCheckInRules(createdRules)
  await ui.events.openEventQr(event.name)
  const scanResult = await ui.events.waitForScanResult(expectedScan)
  rule.scanResult = scanResult
  // The report should agree with the scan that actually happened.
  const reportResult = scanResult === 'Approved' ? 'Passed' : 'Failed'
  saveCheckInRules(createdRules)
  log(`Scan result for ${event.name}: ${scanResult}`)
  await ui.events.closeQrTab()

  await ui.reports.open()
  const report = {
    name: `${rule.name} Report`,
    description: `Detailed report for ${event.name}`,
    eventName: event.name,
    startDate: CheckInEventPage.formatDate(reportStart),
    endDate: CheckInEventPage.formatDate(reportEnd),
    expectedResult: reportResult,
    groups: rule.groups,
  }
  await ui.reports.create(report)
  const audit = await ui.reports.verify(report)
  completedFlows.push({
    title,
    ruleName: rule.name,
    eventName: event.name,
    reportName: report.name,
    scanResult,
    reportResult,
    startDate: event.startDate,
    endDate: event.endDate,
    groups: rule.groups,
    audit,
  })
  writeCheckInReport(completedFlows)
  log(`Checked ${event.name}: ${reportResult}`)
}

test.describe('CheckIN rules', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await new AdminLoginPage(page).loginViaScanQr()
    // The HubSpot chat bubble sits over the Publish and Save buttons and blocks clicks.
    await page.addStyleTag({ content: '#hubspot-messages-iframe-container { display: none !important; }' })
  })

  test('shows Cancel, Save Draft and Publish, and highlights the empty rule name', async ({ page }) => {
    const ui = pages(page)
    await openQaAutomation(ui)
    await ui.rules.clickAddRule()
    await ui.addRule.expectAllButtons()
    await ui.addRule.expectEmptyFormValidation()
    await ui.addRule.cancel()
    await expect(page.getByText(FOLDER).first()).toBeVisible()
  })

  test('saves a rule as draft', async ({ page }) => {
    const ui = pages(page)
    const suffix = faker.string.alphanumeric(6).toLowerCase()
    const draft = {
      name: `CheckIN Draft ${suffix}`,
      description: `CheckIN draft ${suffix}`,
    }

    await openQaAutomation(ui)
    await ui.rules.clickAddRule()
    await ui.addRule.verifySelectedFolder(FOLDER)
    await ui.addRule.fillDetails(draft.name, draft.description)
    await ui.addRule.addCondition(1, {
      attribute: 'Age',
      operator: 'Greater Than',
      comparisonType: 'Static Value',
      value: '18',
      valueKind: 'option',
    })
    await ui.addRule.saveDraft(draft.name)
    log(`Saved CheckIN draft: ${draft.name}`)
  })

  test('publishes the true rule and checks in with an approved scan', async ({ page }) => {
    const rule = await createRule(page, { namePrefix: 'CheckIN QA', groups: TRUE_GROUPS })
    await createEvent(page, { rule, title: 'True rule', expectedScan: 'Approved', expectedReport: 'Passed' })
  })

  test('publishes the fake rule and checks in with a rejected scan', async ({ page }) => {
    const rule = await createRule(page, { namePrefix: 'CheckIN QA Fake', groups: FAKE_GROUPS })
    await createEvent(page, { rule, title: 'Fake rule', expectedScan: 'Rejected', expectedReport: 'Failed' })
  })
})
