import { expect } from '@playwright/test'
import { exact, log } from '../../common/dom.js'

export const TRIGGER_NODES = ['Scheduled Execution', 'Event Trigger', 'Manual Trigger', 'Receive Webhook']

export default class WorkflowBuilderPage {
  constructor(page) {
    this.page = page
  }

  nameInput() {
    return this.page.locator('input#workflow-name')
  }

  /**
   * The builder shows "Loading..." while it fetches the draft. When that finishes it writes
   * the default "New Workflow (1)" into the name field, so typing before then gets overwritten.
   */
  async waitUntilLoaded() {
    await expect(this.page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(0, { timeout: 60000 })
  }

  /** Replaces the default "New Workflow (1)" name with a unique one. */
  async setName(name) {
    const input = this.nameInput()
    await expect(input).toBeVisible({ timeout: 20000 })
    await this.waitUntilLoaded()
    await input.fill(name)
    await expect(input).toHaveValue(name)
    for (let i = 0; i < 4; i += 1) {
      await this.page.waitForTimeout(500)
      const value = await input.inputValue()
      if (value !== name) {
        throw new Error(`Workflow name reverted to "${value}" ${(i + 1) * 500}ms after typing "${name}"`)
      }
    }
  }

  /** Puts the name back if a later step restored "New Workflow (1)". */
  async keepName(name) {
    if ((await this.nameInput().inputValue()) !== name) await this.setName(name)
    await expect(this.nameInput()).toHaveValue(name)
  }

  async openAddTrigger() {
    await this.page.getByText(exact('Add Trigger')).first().click()
    await expect(this.page.getByText(exact('Trigger')).first()).toBeVisible()
  }

  async expectTriggerNodes(nodes = TRIGGER_NODES) {
    for (const node of nodes) {
      await expect(this.page.getByText(exact(node)).first(), `trigger node "${node}"`).toBeVisible()
    }
  }

  /** The node picker, whether it opens as a popover or the right-hand panel. */
  picker() {
    return this.page.locator('.wf-node-picker').first()
  }

  /**
   * A picker row's accessible name includes its subtitle ("Scheduled Execution Starts the
   * workflow..."), so match the label at the start of the text as well as on its own.
   * Scoped to the node picker (or main) so labels like "Kyc" never match the left sidebar.
   */
  pickerItem(label) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`^${escaped}(\\b|$)`, 'i')
    return this.picker().getByText(pattern)
  }

  /** The node settings card. The header also has a Save button, so take the innermost card. */
  configPanel(title) {
    return this.page
      .locator('div')
      .filter({ has: this.page.getByRole('heading', { name: exact(title) }) })
      .filter({ has: this.page.getByRole('button', { name: /^Save$/ }) })
      .last()
  }

  async boxValue(box) {
    return box.evaluate((el) => (el.value ?? el.textContent ?? '').trim())
  }

  async clickPickerItem(label) {
    const scope = (await this.picker().isVisible().catch(() => false)) ? this.picker() : this.page.locator('main')
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const item = scope.getByText(new RegExp(`^${escaped}(\\b|$)`, 'i'))
    if (!(await item.first().isVisible().catch(() => false))) {
      const search = scope.getByPlaceholder('Search Nodes')
      await search.fill(label)
      await this.page.waitForTimeout(400)
    }
    await expect(item.first()).toBeVisible({ timeout: 10000 })
    await item.first().click()
    await this.page.waitForTimeout(500)
  }

  canvasNode(name) {
    return this.page.locator('.react-flow__node').filter({ hasText: name }).last()
  }

  /**
   * The + on a node adds the next empty node. Clicking that empty node opens the node menu.
   */
  async openNextNodeMenu(fromNodeName) {
    const before = await this.page.locator('.react-flow__node').count()
    const node = this.canvasNode(fromNodeName)
    await expect(node).toBeVisible({ timeout: 20000 })
    // .wf-handle-wrapper is a 0x0 box holding an invisible React Flow handle. The visible "+" is the sibling .wf-output-add.
    const plus = node.locator('.wf-output-add')
    await expect(plus.first()).toBeVisible()
    await plus.first().click()

    await expect.poll(() => this.page.locator('.react-flow__node').count(), { timeout: 15000 }).toBeGreaterThan(before)
    await this.page.waitForTimeout(500)

    // A single click on the new empty node opens the "Nodes Category" menu.
    const placeholder = this.page
      .locator('.react-flow__node')
      .filter({ has: this.page.locator('svg.lucide-plus') })
      .filter({ hasNot: this.page.locator('.wf-node-name') })
      .last()
    await expect(placeholder).toBeVisible({ timeout: 10000 })
    await placeholder.click()
    await this.page.waitForTimeout(500)

    const search = this.page.getByPlaceholder('Search Nodes')
    await expect(search).toBeVisible({ timeout: 15000 })
  }

  async chooseSelect(scope, option) {
    const control = scope.locator('.react-select__control').first()
    if (await control.isVisible().catch(() => false)) await control.click()
    else await scope.getByRole('combobox').first().click()
    const choice = this.page.locator('.react-select__option, [role="option"]').filter({ hasText: option }).first()
    await expect(choice).toBeVisible({ timeout: 10000 })
    await choice.click()
  }

  async fillField(scope, label, value) {
    const block = scope
      .locator('div')
      .filter({ hasText: label })
      .filter({ has: this.page.getByRole('textbox') })
      .last()
    const input = block.getByRole('textbox').first()
    await expect(input).toBeVisible()
    await input.fill(value)
  }

  async fillByLabel(scope, label, value) {
    const input = scope.locator('div').filter({ hasText: exact(label) }).last().locator('input').first()
    await expect(input).toBeVisible()
    await input.fill(value)
  }

  async saveConfig(title) {
    const panel = this.configPanel(title)
    await panel.getByRole('button', { name: /^Save$/ }).click()
    await expect(panel.getByRole('button', { name: /^Save$/ })).toBeHidden({ timeout: 20000 })
  }

  /**
   * Scheduled Execution as a fixed time. Hour is 0-23, so 20 is 8:00 PM.
   * Timezone is left blank on purpose.
   */
  async addScheduledExecution({ date, hour = '20', minute = '00' }) {
    log(`Scheduled Execution fixed time ${date} ${hour}:${minute}`)
    await this.clickPickerItem('Scheduled Execution')
    const panel = this.configPanel('Scheduled Execution')
    await expect(panel.getByText(/^Schedule Type/)).toBeVisible()
    await this.chooseSelect(panel, /^Fixed time$/i)
    const dateInput = panel.getByRole('textbox', { name: 'Enter date' })
    await dateInput.click()
    const calendar = this.page.getByRole('dialog', { name: 'Choose Date' })
    await expect(calendar).toBeVisible({ timeout: 10000 })
    // Pick the day from the calendar so the picker stores local midnight (matching manual creation),
    // rather than typing YYYY-MM-DD which stores UTC midnight.
    const day = Number(date.split('-')[2])
    const dayCell = calendar.locator('.react-datepicker__day:not(.react-datepicker__day--outside-month)').filter({ hasText: new RegExp(`^${day}$`) }).first()
    if (await dayCell.isVisible().catch(() => false)) {
      await dayCell.click()
    } else {
      await dateInput.fill(date)
      await panel.getByRole('heading', { name: /^Scheduled Execution$/i }).click()
    }
    await expect(calendar).toBeHidden({ timeout: 10000 })
    const boxes = panel.getByRole('textbox')
    const hourBox = boxes.nth(1)
    const minutePlaceholder = panel.getByPlaceholder('Enter minute')
    const minuteBox = (await minutePlaceholder.count()) ? minutePlaceholder.first() : boxes.nth(2)
    await hourBox.fill(String(hour))
    await minuteBox.fill(String(minute))
    await expect.poll(() => this.boxValue(hourBox)).toMatch(new RegExp(`^0*${Number(hour)}$`))
    await expect.poll(() => this.boxValue(minuteBox)).toMatch(new RegExp(`^0*${Number(minute)}$`))
    await this.saveConfig('Scheduled Execution')
    await expect(this.page.getByRole('heading', { name: /^Scheduled Execution$/i })).toBeHidden()
    await expect(this.canvasNode('Scheduled Execution')).toBeVisible()
  }

  async addKycCustomerVerification({ firstName, lastName, email, phone, addons }) {
    log('KYC Customer Verification')
    await this.openNextNodeMenu('Scheduled Execution')
    await this.clickPickerItem('Action')
    await this.clickPickerItem('Kyc')
    await this.clickPickerItem('KYC Customer Verification')

    const panel = this.configPanel('KYC Customer Verification')
    await expect(panel).toBeVisible({ timeout: 15000 })
    await this.fillField(panel, /^First Name/, firstName)
    await this.fillField(panel, /^Last Name/, lastName)
    await this.fillField(panel, /^Email/, email)
    if (phone) await this.fillField(panel, /^Phone Number/, phone)

    // Click the react-select control; the placeholder text sits under the input container and can't take clicks.
    await panel.locator('.react-select__control').filter({ hasText: /Select multiple/i }).first().click()
    const customer = this.page.locator('.react-select__option, [role="option"]').filter({ hasText: /customer/i }).first()
    await expect(customer).toBeVisible({ timeout: 10000 })
    await customer.click()
    // Escape closes the whole node dialog, so click the heading to close the multi-select menu.
    await panel.getByRole('heading', { name: /^KYC Customer Verification$/i }).click()

    for (const addon of addons) {
      const box = panel.getByRole('checkbox', { name: new RegExp(addon, 'i') })
      if (await box.count()) await box.first().check()
      else await panel.getByText(new RegExp(addon, 'i')).first().click()
    }

    await this.saveConfig('KYC Customer Verification')
    await expect(this.canvasNode('KYC Customer')).toBeVisible()
  }

  async fillSendEmailForm({ email, subject, body }) {
    const panel = this.configPanel('Send Email')
    await expect(panel).toBeVisible({ timeout: 15000 })
    const boxes = panel.getByRole('textbox')
    await boxes.nth(0).click()
    await boxes.nth(0).fill(email)
    await boxes.nth(1).click()
    await boxes.nth(1).fill(subject)
    const bodyBox = panel.locator('[contenteditable="true"]').last()
    await bodyBox.click()
    await bodyBox.fill(body)
    await this.saveConfig('Send Email')
    await expect(this.canvasNode('Send Email')).toBeVisible()
  }

  async addSendEmail({ email, subject, body }) {
    log(`Send Email to ${email}`)
    await this.openNextNodeMenu('KYC Customer')
    await this.clickPickerItem('Send Email')
    await this.fillSendEmailForm({ email, subject, body })
  }

  async addManualTrigger(eventName = 'KYC Task Completion') {
    log(`Manual Trigger (${eventName})`)
    await this.clickPickerItem('Manual Trigger')
    const panel = this.configPanel('Manual Trigger')
    await expect(panel).toBeVisible({ timeout: 15000 })
    await this.chooseSelect(panel, new RegExp(`^${eventName}$`, 'i'))
    await this.saveConfig('Manual Trigger')
    await expect(this.canvasNode('Manual Trigger')).toBeVisible()
  }

  /** Picks a variable from the "Data Variables" popover that opens when focusing a variable-aware input. */
  async pickDataVariable(label) {
    const popover = this.page.locator('.wf-input-focus-popover')
    await expect(popover).toBeVisible({ timeout: 10000 })
    const item = popover.locator('.wf-ifp-field-label').filter({ hasText: new RegExp(`^${label}$`, 'i') }).first()
    if (!(await item.isVisible().catch(() => false))) {
      await popover.getByPlaceholder(/search variables/i).fill(label)
      await this.page.waitForTimeout(400)
    }
    await expect(item).toBeVisible({ timeout: 10000 })
    await item.click()
    await this.page.waitForTimeout(300)
  }

  async addConditional({ fromNode = 'Manual Trigger', variable = 'Status', operator = 'EQUALS', value = 'Success' } = {}) {
    log(`Conditional: ${variable} ${operator} ${value}`)
    await this.openNextNodeMenu(fromNode)
    await this.clickPickerItem('Flow Control')
    await this.clickPickerItem('Conditional')

    const panel = this.configPanel('Conditional')
    await expect(panel).toBeVisible({ timeout: 15000 })

    // Left field: Data Variable (e.g. Status)
    const boxes = panel.getByRole('textbox')
    await boxes.first().click()
    await this.pickDataVariable(variable)

    // Middle field: operator select (e.g. EQUALS)
    const selects = panel.locator('.react-select__control')
    await selects.first().click()
    const opChoice = this.page.locator('.react-select__option, [role="option"]').filter({ hasText: new RegExp(`^${operator}$`, 'i') }).first()
    await expect(opChoice).toBeVisible({ timeout: 10000 })
    await opChoice.click()
    await this.page.waitForTimeout(300)

    // Right field: value select or textbox (e.g. Success)
    if ((await selects.count()) >= 2) {
      await selects.nth(1).click()
      const valChoice = this.page.locator('.react-select__option, [role="option"]').filter({ hasText: new RegExp(`^${value}$`, 'i') }).first()
      await expect(valChoice).toBeVisible({ timeout: 10000 })
      await valChoice.click()
    } else {
      await boxes.last().fill(value)
    }

    await this.saveConfig('Conditional')
    await expect(this.canvasNode('Conditional')).toBeVisible()
    await this.page.waitForTimeout(500)
  }

  /**
   * Opens the node picker on an existing empty "+" placeholder node.
   * For Conditional branches, placeholders are sorted top-to-bottom: 0 = True (top), 1 = False (bottom).
   */
  async openPlaceholderMenu(branch = 'top') {
    const placeholders = this.page
      .locator('.react-flow__node')
      .filter({ has: this.page.locator('svg.lucide-plus') })
      .filter({ hasNot: this.page.locator('.wf-node-name') })
    await expect(placeholders.first()).toBeVisible({ timeout: 15000 })
    const count = await placeholders.count()
    let targetIndex = 0
    if (count > 1) {
      const ys = []
      for (let i = 0; i < count; i += 1) {
        const box = await placeholders.nth(i).boundingBox()
        ys.push({ i, y: box ? box.y : 0 })
      }
      ys.sort((a, b) => a.y - b.y)
      targetIndex = branch === 'bottom' ? ys[ys.length - 1].i : ys[0].i
    }
    await placeholders.nth(targetIndex).click()
    await this.page.waitForTimeout(500)
    await expect(this.page.getByPlaceholder('Search Nodes')).toBeVisible({ timeout: 15000 })
  }

  async addAssignTasksOnTrue({ taskType = 'KYC', userIdVar = 'UserId', tasks = ['PEP Check', 'SSN Verification'] } = {}) {
    log(`Assign Tasks on True (${taskType}: ${tasks.join(', ')})`)
    await this.openPlaceholderMenu('top')
    await this.clickPickerItem('Assign Tasks')

    const panel = this.configPanel('Assign Tasks')
    await expect(panel).toBeVisible({ timeout: 15000 })
    await this.chooseSelect(panel, new RegExp(`^${taskType}$`, 'i'))
    await this.page.waitForTimeout(400)

    const userIdInput = panel.getByRole('textbox').first()
    await userIdInput.click()
    await this.pickDataVariable(userIdVar)

    for (const task of tasks) {
      const box = panel.getByRole('checkbox', { name: new RegExp(task, 'i') })
      if (await box.count()) await box.first().check()
      else await panel.getByText(new RegExp(task, 'i')).first().click()
    }

    await this.saveConfig('Assign Tasks')
    await expect(this.canvasNode('Assign Tasks')).toBeVisible()
  }

  async addSendEmailOnFalse({ email, subject, body }) {
    log(`Send Email on False to ${email}`)
    await this.openPlaceholderMenu('bottom')
    await this.clickPickerItem('Send Email')
    await this.fillSendEmailForm({ email, subject, body })
  }

  /** Top-right Save. This is the one that stores the workflow, after every node is saved. */
  async saveWorkflow() {
    const button = this.page.getByRole('button', { name: /^Save$/ })
    await expect(button).toBeVisible({ timeout: 20000 })
    await button.click()
    const publish = this.page.getByRole('button', { name: /^Publish$/ })
    await expect(publish).toBeVisible({ timeout: 30000 })
    await expect(publish).toBeEnabled({ timeout: 20000 })
    await this.page.waitForTimeout(2000)
  }

  async publish() {
    const publish = this.page.getByRole('button', { name: /^Publish$/ })
    await expect(publish).toBeVisible({ timeout: 20000 })
    await expect(publish).toBeEnabled({ timeout: 20000 })
    await publish.click()
    const dialog = this.page.getByRole('dialog').getByRole('button', { name: /^(Publish|Confirm|Yes)$/i })
    if (await dialog.first().isVisible({ timeout: 3000 }).catch(() => false)) await dialog.first().click()
    await publish.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(2000)
  }

  async openExecutionHistory() {
    await this.page.getByRole('button', { name: /^Execution History$/ }).click()
    await expect(this.page.getByText(/Execution History/i).last()).toBeVisible({ timeout: 20000 })
  }
}
