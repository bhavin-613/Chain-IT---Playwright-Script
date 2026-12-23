import { faker } from '@faker-js/faker'
import { test, expect } from '../../common/test.js'
import { log } from '../../common/dom.js'
import { readJson, writeJson } from '../../common/files.js'
import AdminLoginPage from '../pages/AdminLoginPage.js'
import BusinessRulesPage from '../pages/BusinessRulesPage.js'
import AddRulePage from '../pages/AddRulePage.js'
import AddEventPage from '../pages/AddEventPage.js'
import PwaVerifyPage from '../pages/PwaVerifyPage.js'
import ReportsPage from '../pages/ReportsPage.js'
import { saveAgeRule } from '../support/ageRule.js'
import { writeAgeReport } from '../support/e2eReport.js'
import { currentTarget, projectPath } from '../support/target.js'

const PRODUCT = 'Age App'
const FOLDER = 'QA Automation'
const PERSON = currentTarget().person

// Root holds first name, last name and age. Sex and BeingID sit together in the group opened after those.
const REAL_GROUPS = [
  [
    { attribute: 'First Name', operator: 'Contains', comparisonType: 'Static Value', value: PERSON.firstName, valueKind: 'text' },
    { attribute: 'Last Name', operator: 'Contains', comparisonType: 'Static Value', value: PERSON.lastName, valueKind: 'text' },
    { attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '18', valueKind: 'option' },
  ],
  [
    { attribute: 'Sex', operator: 'Contains', comparisonType: 'Static Value', value: PERSON.sex, valueKind: 'auto' },
    { attribute: 'BeingID Level', operator: 'Equals', comparisonType: 'Static Value', value: 'Level 5', valueKind: 'option' },
  ],
]

// Same attributes as the true rule, with values that do not match the scanned person, so the scan comes back Rejected.
const FAKE_GROUPS = [
  [
    { attribute: 'First Name', operator: 'Contains', comparisonType: 'Static Value', value: 'Henry', valueKind: 'text' },
    { attribute: 'Last Name', operator: 'Contains', comparisonType: 'Static Value', value: 'Brooks', valueKind: 'text' },
    { attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '60', valueKind: 'option' },
  ],
  [
    { attribute: 'Sex', operator: 'Contains', comparisonType: 'Static Value', value: PERSON.mismatchSex, valueKind: 'auto' },
    { attribute: 'BeingID Level', operator: 'Greater Than', comparisonType: 'Static Value', value: 'Level 7', valueKind: 'option' },
  ],
]

// Later tests reuse the true and fail flows. Playwright restarts the worker after a failure, which clears
// module state, so flows are kept on disk. The parent process ID ties them to the current run only.
const RUN_ID = process.ppid
const flowsFile = projectPath(`runtime/${currentTarget().name}/age-app-pwa-flows.json`)

function savedFlows() {
  const saved = readJson(flowsFile)
  return saved?.runId === RUN_ID ? saved.flows : []
}

function savedFlow(title) {
  return savedFlows().find((flow) => flow.title === title)
}

function saveFlow(flow) {
  const flows = [...savedFlows(), flow]
  writeJson(flowsFile, { runId: RUN_ID, flows })
  return flows
}

// Body text (including hidden nodes) plus the values typed into inputs and textareas.
function builderText(page) {
  return page.evaluate(() => {
    const typed = [...document.querySelectorAll('input, textarea')].map((el) => el.value).join('\n')
    return `${document.body.textContent}\n${typed}`
  })
}

// Creates a rule and an event, then runs the PWA verification.
// mode 'share' ticks the checkbox, clicks Share, closes the PWA/QR tabs, and creates + verifies the report in ChainIT.
// mode 'reject' clicks Reject and stops.
async function runPwaFlow(page, { title, namePrefix, groups, expectedScan, mode }) {
  const businessRules = new BusinessRulesPage(page)
  const addRule = new AddRulePage(page)
  const addEvent = new AddEventPage(page)
  const reports = new ReportsPage(page)

  const suffix = faker.string.alphanumeric(6).toLowerCase()
  const rule = {
    name: `${namePrefix} ${suffix}`,
    description: `${namePrefix} verification ${suffix}`,
    product: PRODUCT,
    folder: FOLDER,
    orgName: currentTarget().orgName,
    groups,
  }
  // The PWA must share exactly the attributes this rule asks for.
  const ruleAttributes = [...new Set(groups.flat().map((condition) => condition.attribute))]

  // 1. Create rule
  await businessRules.openFromSidebar()
  await businessRules.openProduct(PRODUCT)
  await businessRules.verifyAgeApp()
  await businessRules.openFolder(FOLDER)
  await businessRules.clickAddRule()

  await addRule.verifySelectedFolder(FOLDER)
  await addRule.fillDetails(rule.name, rule.description)
  await addRule.buildRule(rule.groups)

  await expect
    .poll(async () => {
      const text = await builderText(page)
      return groups
        .flat()
        .filter((condition) => !text.includes(condition.value))
        .map((condition) => condition.attribute)
    }, { message: 'rule values shown in the builder' })
    .toEqual([])
  await expect
    .poll(async () => ((await builderText(page)).match(/Group Level-2/g) || []).length, { message: 'groups' })
    .toBeGreaterThan(0)

  await addRule.save(rule.name)
  saveAgeRule(rule)
  log(`Saved AgeApp PWA rule: ${rule.name}`)

  // 2. Create event
  const eventStart = new Date()
  const eventEnd = new Date(eventStart)
  eventEnd.setDate(eventStart.getDate() + 3)
  const reportStart = new Date(eventStart)
  reportStart.setDate(eventStart.getDate() - 1)
  const reportEnd = new Date(eventEnd)
  reportEnd.setDate(eventEnd.getDate() + 1)
  const event = {
    name: `${namePrefix} Event ${suffix}`,
    description: `In-person age check for ${rule.name}`,
    folder: FOLDER,
    ruleName: rule.name,
    startDate: AddEventPage.formatDate(eventStart),
    endDate: AddEventPage.formatDate(eventEnd),
  }
  await addEvent.create(event)

  // 3. Open QR
  await addEvent.openEventQr(event.name)

  // 4. Open PWA in a new tab. Log in manually (phone OTP and face scan).
  await addEvent.openPwaTab(currentTarget().pwaUrl)
  const pwa = new PwaVerifyPage(addEvent.pwaPage)

  // 5. Click the manual scan button (and save PWA session once logged in), then scan the event QR with the PC webcam.
  await pwa.startScan()
  await addEvent.savePwaSession()
  await pwa.waitForConsent()

  // 6. Check the shared data matches the rule exactly while the modal is open, then click Okay.
  const shared = await pwa.readSharedAttributes()
  pwa.assertOnlyRuleAttributes(shared, ruleAttributes)
  await pwa.closeSharedDialog()

  if (mode === 'reject') {
    // 7a. Reject: stop after clicking Reject for now.
    await pwa.reject()
    log(`Clicked Reject for ${rule.name}`)
    saveAgeRule({ ...rule, eventName: event.name, sharedAttributes: shared, consent: 'Rejected' })
    await addEvent.closePwaTab()
    await addEvent.closeQrTab()
    return
  }

  // 7b. Agree, Share, and confirm the PWA outcome screen (Success! or Validation failed).
  await pwa.agreeAndShare()
  await pwa.expectOutcome(expectedScan)

  // 8. Close the PWA screen and QR tab, then move back to ChainIT to create and verify the report.
  await addEvent.closePwaTab()
  await addEvent.closeQrTab()

  const scanResult = expectedScan
  const reportResult = scanResult === 'Approved' ? 'Passed' : 'Failed'
  log(`PWA outcome confirmed (${scanResult}); creating report (expected: ${reportResult})`)
  saveAgeRule({ ...rule, eventName: event.name, scanResult, sharedAttributes: shared })

  await reports.open()
  const report = {
    name: `${namePrefix} Report ${suffix}`,
    description: `Detailed report for ${event.name}`,
    eventName: event.name,
    startDate: AddEventPage.formatDate(reportStart),
    endDate: AddEventPage.formatDate(reportEnd),
    expectedResult: reportResult,
    groups,
  }
  await reports.create(report)
  const audit = await reports.verify(report)
  const flows = saveFlow({
    title,
    ruleName: rule.name,
    eventName: event.name,
    reportName: report.name,
    scanResult,
    reportResult,
    startDate: event.startDate,
    endDate: event.endDate,
    groups,
    audit,
  })
  writeAgeReport(flows)
  log(`Checked ${event.name}: ${reportResult}`)
}

test.describe('AgeApp PWA', () => {
  // Runs in file order on one worker. Not serial, so one failure does not skip the remaining tests.
  test.describe.configure({ mode: 'default' })

  test.beforeEach(async ({ page }) => {
    log(`Environment: ${currentTarget().name}`)
    await new AdminLoginPage(page).loginViaScanQr()
    // The HubSpot chat bubble sits over the Save button and blocks clicks.
    await page.addStyleTag({ content: '#hubspot-messages-iframe-container { display: none !important; }' })
  })

  test('highlights required fields when Save is clicked with nothing filled', async ({ page }) => {
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)
    const addEvent = new AddEventPage(page)

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.expectEmptyFormValidation()

    await addEvent.openEvents()
    await addEvent.clickAddEvent()
    await addEvent.expectEmptyFormValidation()
  })

  test('true rule: shared data matches, Share, success, and Detailed report is Passed', async ({ page }) => {
    await runPwaFlow(page, {
      title: 'True rule',
      namePrefix: 'Age PWA QA',
      groups: REAL_GROUPS,
      expectedScan: 'Approved',
      mode: 'share',
    })
  })

  test('fail rule: shared data matches, Share, failed screen, and Detailed report is Failed', async ({ page }) => {
    await runPwaFlow(page, {
      title: 'Fail rule',
      namePrefix: 'Age PWA QA Fake',
      groups: FAKE_GROUPS,
      expectedScan: 'Rejected',
      mode: 'share',
    })
  })

  test('dummy rule: clicks Reject on the consent screen', async ({ page }) => {
    await runPwaFlow(page, {
      title: 'Dummy reject',
      namePrefix: 'Age PWA Dummy',
      groups: REAL_GROUPS,
      expectedScan: null,
      mode: 'reject',
    })
  })

  test('cancels rule creation without saving a new rule', async ({ page }) => {
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)
    const unsavedName = `Age QA Cancelled ${faker.string.alphanumeric(5).toLowerCase()}`

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.fillDetails(unsavedName, 'Should not be saved')
    await addRule.cancel()
    await expect(page.getByText(unsavedName)).toHaveCount(0)
  })

  test('blocks creating a rule with a duplicate name', async ({ page }) => {
    const existingRule = savedFlow('True rule')?.ruleName
    expect(existingRule, 'true rule from core flow').toBeTruthy()
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.fillDetails(existingRule, 'Duplicate name check')
    await addRule.buildRule([
      [{ attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '18', valueKind: 'option' }],
    ])
    const save = page.getByRole('button', { name: /^Save$/ })
    await save.scrollIntoViewIfNeeded()
    await save.click()
    await expect(page).toHaveURL(/\/rule\/add/)
  })

  test('finds both created rules in Business Rules', async ({ page }) => {
    const [trueFlow, fakeFlow] = [savedFlow('True rule'), savedFlow('Fail rule')]
    expect(trueFlow?.ruleName, 'true rule').toBeTruthy()
    expect(fakeFlow?.ruleName, 'fake rule').toBeTruthy()
    const businessRules = new BusinessRulesPage(page)

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    for (const ruleName of [trueFlow.ruleName, fakeFlow.ruleName]) {
      const search = page.locator('input[placeholder*="Search" i]').first()
      if (await search.isVisible().catch(() => false)) {
        await search.fill(ruleName)
      }
      await expect(page.getByText(ruleName).first()).toBeVisible({ timeout: 15000 })
    }
  })

  test('finds both created events as Active in Events', async ({ page }) => {
    const [trueFlow, fakeFlow] = [savedFlow('True rule'), savedFlow('Fail rule')]
    expect(trueFlow?.eventName, 'true event').toBeTruthy()
    expect(fakeFlow?.eventName, 'fake event').toBeTruthy()
    const addEvent = new AddEventPage(page)

    await addEvent.openEvents()
    for (const eventName of [trueFlow.eventName, fakeFlow.eventName]) {
      await addEvent.searchEvent(eventName)
      const row = page.locator('tr').filter({ hasText: eventName }).first()
      await expect(row).toContainText(/Active/i)
    }
  })

  test('highlights required fields when Generate Report is clicked with nothing filled', async ({ page }) => {
    const reports = new ReportsPage(page)
    await reports.open()
    await reports.expectEmptyFormValidation()
  })

  test('generates a Summary report for the true event', async ({ page }) => {
    const trueFlow = savedFlow('True rule')
    expect(trueFlow?.eventName, 'true event').toBeTruthy()
    const reports = new ReportsPage(page)
    const start = new Date()
    start.setDate(start.getDate() - 1)
    const end = new Date()
    end.setDate(end.getDate() + 4)

    await reports.open()
    const reportName = `Age QA Summary ${faker.string.alphanumeric(5).toLowerCase()}`
    await reports.create({
      name: reportName,
      description: `Summary report for ${trueFlow.eventName}`,
      eventName: trueFlow.eventName,
      startDate: AddEventPage.formatDate(start),
      endDate: AddEventPage.formatDate(end),
      reportType: /^Summary$/i,
    })
    await reports.rejectPageError()
  })

  test('filters reports by Event Status (Active)', async ({ page }) => {
    const [trueFlow, fakeFlow] = [savedFlow('True rule'), savedFlow('Fail rule')]
    expect(trueFlow?.eventName, 'true event').toBeTruthy()
    expect(fakeFlow?.eventName, 'fake event').toBeTruthy()
    const reports = new ReportsPage(page)
    const start = new Date()
    start.setDate(start.getDate() - 1)
    const end = new Date()
    end.setDate(end.getDate() + 4)
    const startDate = AddEventPage.formatDate(start)
    const endDate = AddEventPage.formatDate(end)

    for (const [flow, expected] of [
      [trueFlow, 'Passed'],
      [fakeFlow, 'Failed'],
    ]) {
      await reports.open()
      const reportName = `Age QA Active ${expected} ${faker.string.alphanumeric(5).toLowerCase()}`
      await reports.create({
        name: reportName,
        description: `Active-only report for ${flow.eventName}`,
        eventName: flow.eventName,
        startDate,
        endDate,
        eventStatus: /^Active$/i,
      })
      await reports.reportsLink().click()
      await page.locator('input[placeholder*="Search" i]').first().fill(reportName)
      const reportRow = page.locator('tr').filter({ hasText: reportName }).first()
      await expect(reportRow).toBeVisible()
      await reportRow.dblclick()
      await expect(page.getByText(/Report Output/).first()).toBeVisible()
      await expect(reports.eventRow(flow.eventName)).toContainText(expected)
      await reports.rejectPageError()
    }
  })

  test('saves a rule as draft and publishes it (if Draft is supported)', async ({ page }) => {
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)
    const draftName = `Age QA Draft ${faker.string.alphanumeric(5).toLowerCase()}`

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.fillDetails(draftName, 'Draft rule verification')
    await addRule.buildRule([
      [{ attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '18', valueKind: 'option' }],
    ])

    const saveDraft = page.getByRole('button', { name: /^Save Draft$/i })
    test.skip(!(await saveDraft.isVisible().catch(() => false)), 'Age App Add Rule does not have a Save Draft button')
    await saveDraft.click()
    await expect(page).not.toHaveURL(/\/rule\/add/, { timeout: 20000 })
    await expect(page.getByText(draftName).first()).toBeVisible()
  })

  test('edits an existing rule and persists the updated description', async ({ page }) => {
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)
    const suffix = faker.string.alphanumeric(5).toLowerCase()
    const ruleName = `Age QA Edit ${suffix}`
    const updatedDesc = `Updated rule description ${suffix}`

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.fillDetails(ruleName, 'Initial rule description')
    await addRule.buildRule([
      [{ attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '18', valueKind: 'option' }],
    ])
    await addRule.save(ruleName)

    const row = page.locator('tr').filter({ hasText: ruleName }).first()
    await expect(row).toBeVisible({ timeout: 15000 })
    // Clicking the rule opens its detail page at /configuration/business-rules/age_app/<id>.
    await row.getByText(ruleName).first().click()
    await expect(page).toHaveURL(/\/business-rules\/age_app\/[0-9a-f-]+/, { timeout: 20000 })
    const edit = page.getByRole('button', { name: /^Edit( Rule)?$/i }).first()
    test.skip(!(await edit.isVisible().catch(() => false)), 'No Edit button on the rule detail page')
    await edit.click()
    await addRule.fillDetails(ruleName, updatedDesc)
    await addRule.save(ruleName)
    await expect(page.getByText(updatedDesc).first()).toBeVisible({ timeout: 15000 })
  })

  test('evaluates an OR group rule with one true and one false condition as Approved', async ({ page }) => {
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)
    const addEvent = new AddEventPage(page)
    const suffix = faker.string.alphanumeric(5).toLowerCase()
    const ruleName = `Age QA OR ${suffix}`

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.fillDetails(ruleName, `OR logic test ${suffix}`)
    const orToggle = page.locator('button, [role="button"], span').filter({ hasText: /^OR$/ }).first()
    test.skip(!(await orToggle.isVisible().catch(() => false)), 'OR operator toggle not visible on Add Rule')
    await orToggle.click()
    await addRule.buildRule([
      [
        { attribute: 'First Name', operator: 'Contains', comparisonType: 'Static Value', value: PERSON.firstName, valueKind: 'text' },
        { attribute: 'First Name', operator: 'Contains', comparisonType: 'Static Value', value: 'NonExistentName', valueKind: 'text' },
      ],
    ])
    await addRule.save(ruleName)

    const start = new Date()
    const end = new Date(start)
    end.setDate(start.getDate() + 3)
    const eventName = `Age QA OR Event ${suffix}`
    await addEvent.create({
      name: eventName,
      description: `OR rule scan for ${ruleName}`,
      folder: FOLDER,
      ruleName,
      startDate: AddEventPage.formatDate(start),
      endDate: AddEventPage.formatDate(end),
    })
    await addEvent.openEventQr(eventName)
    await addEvent.openPwaTab(currentTarget().pwaUrl)
    const pwa = new PwaVerifyPage(addEvent.pwaPage)
    await pwa.startScan()
    await pwa.waitForConsent()
    await pwa.agreeAndShare()
    await pwa.expectOutcome('Approved')
    await addEvent.closePwaTab()
    await addEvent.closeQrTab()
  })

  test('deletes or archives a standalone test rule', async ({ page }) => {
    const businessRules = new BusinessRulesPage(page)
    const addRule = new AddRulePage(page)
    const ruleName = `Age QA Delete ${faker.string.alphanumeric(5).toLowerCase()}`

    await businessRules.openFromSidebar()
    await businessRules.openProduct(PRODUCT)
    await businessRules.openFolder(FOLDER)
    await businessRules.clickAddRule()
    await addRule.fillDetails(ruleName, 'Disposable rule for delete check')
    await addRule.buildRule([
      [{ attribute: 'Age', operator: 'Greater Than', comparisonType: 'Static Value', value: '18', valueKind: 'option' }],
    ])
    await addRule.save(ruleName)

    const row = page.locator('tr').filter({ hasText: ruleName }).first()
    await expect(row).toBeVisible({ timeout: 15000 })
    const actions = row.locator('button')
    await actions.last().click()
    const deleteOption = page.getByRole('menuitem', { name: /Delete|Archive/i }).or(page.getByText(/^(Delete|Archive)$/i)).first()
    test.skip(!(await deleteOption.isVisible().catch(() => false)), 'Delete/Archive action not available on rule row')
    await deleteOption.click()
    const confirm = page.getByRole('button', { name: /^(Delete|Confirm|Yes|Archive)$/i }).first()
    if (await confirm.isVisible().catch(() => false)) await confirm.click()
    await expect(page.locator('tr').filter({ hasText: ruleName })).toHaveCount(0, { timeout: 15000 })
  })

  test('rejects an Event when End Date is earlier than Start Date', async ({ page }) => {
    const addEvent = new AddEventPage(page)
    const start = new Date()
    start.setDate(start.getDate() + 5)
    const end = new Date()
    end.setDate(end.getDate() + 1)

    await addEvent.openEvents()
    await addEvent.clickAddEvent()
    await page.getByText(/In-Person/).first().click()
    await page.getByPlaceholder(/Enter event name/i).fill(`Age QA Bad Dates ${faker.string.alphanumeric(5).toLowerCase()}`)
    await page.getByPlaceholder(/Enter event description/i).fill('End date before start date')
    // The calendar greys out days before the start date, so the earlier End Date is typed in directly.
    await addEvent.fillDate(/Start Date/i, AddEventPage.formatDate(start))
    const endInput = page.locator('label').filter({ hasText: /End Date/i }).first().locator('..').locator('input:visible').first()
    await endInput.click({ force: true })
    await endInput.fill(AddEventPage.formatDate(end))
    await endInput.press('Tab')
    await page.getByText(/Event Details/).first().click()
    const save = page.getByRole('button', { name: /^Save$/ })
    await save.scrollIntoViewIfNeeded()
    await save.click({ force: true })
    await expect(page).toHaveURL(/\/age-app\/events\/add/)
  })

  test('edits an active event and saves updated details', async ({ page }) => {
    const trueFlow = savedFlow('True rule')
    expect(trueFlow?.eventName, 'true event').toBeTruthy()
    const addEvent = new AddEventPage(page)

    await addEvent.openEvents()
    await addEvent.searchEvent(trueFlow.eventName)
    const row = page.locator('tr').filter({ hasText: trueFlow.eventName }).first()
    // Actions column: [0] QR Present, [1] Edit pencil, [2] More menu
    await row.locator('button').nth(1).click()
    await expect(page).toHaveURL(/\/age-app\/events\/(edit|update|\w+)/, { timeout: 20000 })
    const desc = page.getByPlaceholder(/Enter event description/i)
    const updated = `Updated event description ${faker.string.alphanumeric(4).toLowerCase()}`
    await desc.fill(updated)
    await expect(desc).toHaveValue(updated)
    const save = page.getByRole('button', { name: /^(Save|Update)$/i }).first()
    await save.scrollIntoViewIfNeeded()
    await save.click()
    await expect(page).toHaveURL(/\/age-app\/events\/?$/, { timeout: 20000 })
  })

  test('deactivates or deletes a standalone event from the Active list', async ({ page }) => {
    const trueFlow = savedFlow('True rule')
    expect(trueFlow?.ruleName, 'true rule').toBeTruthy()
    const addEvent = new AddEventPage(page)
    const start = new Date()
    const end = new Date(start)
    end.setDate(start.getDate() + 2)
    const tempEvent = `Age QA Temp Event ${faker.string.alphanumeric(5).toLowerCase()}`

    await addEvent.create({
      name: tempEvent,
      description: 'Disposable event for deactivate/delete test',
      folder: FOLDER,
      ruleName: trueFlow.ruleName,
      startDate: AddEventPage.formatDate(start),
      endDate: AddEventPage.formatDate(end),
    })
    await addEvent.searchEvent(tempEvent)
    const row = page.locator('tr').filter({ hasText: tempEvent }).first()
    await row.locator('button').last().click()
    const action = page.getByRole('menuitem', { name: /Deactivate|Delete|Inactive|Archive/i }).or(page.getByText(/^(Deactivate|Delete|Archive)$/i)).first()
    test.skip(!(await action.isVisible().catch(() => false)), 'Deactivate/Delete action not available in event menu')
    await action.click()
    const confirm = page.getByRole('button', { name: /^(Deactivate|Delete|Confirm|Yes)$/i }).first()
    if (await confirm.isVisible().catch(() => false)) await confirm.click()
    await expect(page.locator('tr').filter({ hasText: tempEvent })).toHaveCount(0, { timeout: 15000 })
  })

  test('rejects a Report when End Date is earlier than Start Date', async ({ page }) => {
    const trueFlow = savedFlow('True rule')
    expect(trueFlow?.eventName, 'true event').toBeTruthy()
    const reports = new ReportsPage(page)
    const start = new Date()
    start.setDate(start.getDate() + 5)
    const end = new Date()
    end.setDate(end.getDate() + 1)

    await reports.open()
    await page.getByRole('button', { name: /^New Report$/ }).click()
    await expect(page).toHaveURL(/\/generate-report/, { timeout: 20000 })
    await page.getByPlaceholder(/^Report name$/i).fill(`Age QA Bad Report ${faker.string.alphanumeric(4).toLowerCase()}`)
    await reports.selectByLabel(/Verification Type/i, /^In Person Event$/i)
    await reports.selectByLabel(/Event name/i, trueFlow.eventName, { typed: true })
    await reports.selectByLabel(/Event Status/i, /^Both$/i)
    await reports.events.fillDate(/Start Date/i, AddEventPage.formatDate(start), /Report Details/)
    await reports.events.fillDate(/End Date/i, AddEventPage.formatDate(end), /Report Details/)
    await reports.selectByLabel(/Report Type/i, /^Detailed$/i)
    await reports.generate()
    await expect(page).toHaveURL(/\/generate-report/)
  })

  test('exports or downloads a report when export control is available', async ({ page }) => {
    const trueFlow = savedFlow('True rule')
    expect(trueFlow?.reportName, 'true report').toBeTruthy()
    const reports = new ReportsPage(page)

    await reports.open()
    await page.locator('input[placeholder*="Search" i]').first().fill(trueFlow.reportName)
    const reportRow = page.locator('tr').filter({ hasText: trueFlow.reportName }).first()
    await expect(reportRow).toBeVisible()
    await reportRow.dblclick()
    await expect(page.getByText(/Report Output/).first()).toBeVisible()

    const exportBtn = page.getByRole('button', { name: /Export|Download|CSV|PDF/i }).first()
    test.skip(!(await exportBtn.isVisible().catch(() => false)), 'No Export/Download button on Report Output')
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), exportBtn.click()])
    expect(download.suggestedFilename()).toBeTruthy()
  })
})
