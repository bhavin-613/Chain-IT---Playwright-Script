import { expect } from '@playwright/test'
import { exact, findLocator, log, pause, pickOption } from '../../common/dom.js'

const OPERATOR_MATCHERS = {
  Contains: [/^contains$/i, /^contain$/i, /^includes$/i, /^include$/i],
  Equals: [/^equals$/i, /^equal$/i, /^equal to$/i, /^is equal to$/i, /^is$/i, /^=$/],
  'Greater Than Or Equal': [
    /^greater than or equal(s| to)?$/i,
    /^greater than or equals$/i,
    /^more than or equal(s| to)?$/i,
    /^>=$/,
    /^at least$/i,
  ],
  'Less Than Or Equal': [
    /^less than or equal(s| to)?$/i,
    /^less than or equals$/i,
    /^on or before$/i,
    /^before or on$/i,
    /^<=$/,
    /^at most$/i,
  ],
  'On or Before': [
    /^on or before$/i,
    /^before or on$/i,
    /^is on or before$/i,
    /^less than or equal(s| to)?$/i,
    /^<=$/,
  ],
  'Greater Than': [/^greater than$/i, /^more than$/i, /^>$/],
  'Less Than': [/^less than$/i, /^<$/],
  'Equal To': [/^equal to$/i],
}

const STATIC_VALUE_MATCHERS = [/^static value$/i, /^static$/i, /^fixed value$/i, /^literal$/i]

export default class AddRulePage {
  constructor(page) {
    this.page = page
  }

  pause() {
    return pause(this.page)
  }

  async verifySelectedFolder(folder) {
    const page = this.page
    const folderLabel = page.locator('label').filter({ hasText: /^Folder/i }).first()
    await expect(folderLabel).toBeVisible()
    await expect(folderLabel.locator('..').getByText(exact(folder)).first()).toBeVisible()
    await expect(page.getByText(/Root Level-1/).first()).toContainText('AND')
    await expect(page.getByText('Add condition or group to build your rule')).toBeVisible()
  }

  async fillDetails(name, description) {
    await this.fillField(/Rule name/i, name)
    await this.fillField(/Rule description/i, description)
    await expect(this.fieldFor(/Rule name/i).locator('input:visible').first()).toHaveValue(name)
  }

  fieldFor(label) {
    return this.page.locator('label').filter({ hasText: label }).first().locator('..')
  }

  async fillField(label, value) {
    const input = this.fieldFor(label).locator('input:visible, textarea:visible').first()
    await input.fill('')
    await input.fill(value)
  }

  async buildRule(groups) {
    const [rootRules, ...nestedGroups] = groups
    for (const condition of rootRules) await this.addCondition(1, condition)
    await this.pause()

    for (const conditions of nestedGroups) {
      await this.clickBuilderButton('group', 1)
      await this.pause()
      await expect(this.page.getByText(/Group Level-2/).first()).toBeVisible()
      for (const condition of conditions) await this.addCondition(2, condition)
      await this.pause()
    }
  }

  async clickBuilderButton(kind, level) {
    const name =
      kind === 'group'
        ? new RegExp(`^Group \\(L${level}\\)$`, 'i')
        : new RegExp(`^(?:Add )?Condition \\(L${level}\\)$`, 'i')

    const button = this.page.getByRole('button', { name }).filter({ visible: true }).last()
    await expect(button).toBeVisible({ timeout: 20000 })
    await button.scrollIntoViewIfNeeded()
    await button.click()
  }

  async addCondition(level, condition) {
    const { attribute, operator, comparisonType = 'Static Value', value, valueKind = 'auto', fallbackValue } = condition
    log(`${attribute} ${operator} ${comparisonType} ${value}`)

    await this.clickBuilderButton('condition', level)
    await this.pause()
    await this.page.locator('button:visible').filter({ hasText: /^Select Attribute$/i }).last().click()
    await this.selectAttribute(attribute)
    await this.pause()
    const row = await this.openRow(attribute)
    await expect(row).toContainText(attribute)

    await this.chooseDropdown(row, /^Select operator$/i, this.operatorMatchers(operator))
    await this.pause()
    await this.chooseDropdown(
      row,
      /^Select comparison$/i,
      /static/i.test(comparisonType) ? STATIC_VALUE_MATCHERS : [exact(comparisonType)],
    )
    await this.pause()
    await this.fillValue(row, value, valueKind, fallbackValue)
    await this.pause()
  }

  /** Finds the condition row that holds `attribute` and its operator/comparison selects. */
  openRow(attribute) {
    return findLocator(
      this.page,
      ({ source, flags }) => {
        const pattern = new RegExp(source, flags)
        const labels = [...document.querySelectorAll('body *')].filter((el) => {
          if (!window.__pwVisible(el)) return false
          if (!pattern.test((el.innerText || '').trim())) return false
          return ![...el.children].some((child) => pattern.test((child.innerText || '').trim()))
        })
        return labels.reduce((found, label) => {
          if (found) return found
          let node = label.parentElement
          while (node && node !== document.body) {
            const text = node.innerText || ''
            const operators = text.match(/Select operator/gi) || []
            if (operators.length === 1 && /Select comparison/i.test(text) && text.length < 500) return node
            node = node.parentElement
          }
          return null
        }, null)
      },
      { source: exact(attribute).source, flags: 'i' },
      { message: `open row for ${attribute}` },
    )
  }

  async selectAttribute(attribute) {
    // Headless UI's role="dialog" wrapper has no box of its own, so wait on the visible heading instead.
    const dialog = this.page.getByRole('dialog').filter({ has: this.page.getByText(/^Add Attribute$/) })
    await expect(dialog.getByText(/^Add Attribute$/).first()).toBeVisible()
    const search = dialog.getByPlaceholder(/Search Attribute/i)
    await search.fill('')
    await search.fill(attribute)
    await dialog.getByText(exact(attribute)).first().click()
    await this.pause()
    const add = dialog.locator('button[data-test="button-Add Attribute"]')
    await expect(add).toBeEnabled()
    await add.click()
    await expect(this.page.getByRole('dialog')).toHaveCount(0)
  }

  operatorMatchers(operator) {
    const matchers = OPERATOR_MATCHERS[operator]
    if (!matchers) {
      throw new Error(`No operator matchers configured for "${operator}"`)
    }
    return matchers
  }

  async chooseDropdown(row, placeholder, matchers) {
    for (let attempt = 0; ; attempt += 1) {
      const trigger = row.getByText(placeholder).first()
      await trigger.scrollIntoViewIfNeeded()
      await trigger.click({ force: true })
      await this.pause()
      const open = (await this.page.locator('[role="option"]:visible').count()) > 0
      if (open || attempt >= 3) break
    }
    await pickOption(this.page, matchers)
  }

  async fillValue(row, value, valueKind, fallbackValue) {
    const text = String(value)
    const found = await row.evaluate((rowEl) => {
      const textInput = [...rowEl.querySelectorAll('input, textarea')].find((el) => {
        return window.__pwVisible(el) && /please enter the value/i.test(el.getAttribute('placeholder') || '') && !el.value
      })
      const optionField = [...rowEl.querySelectorAll('*')].find((el) => {
        const own = (el.innerText || '').trim()
        if (!/^Select an option$/i.test(own)) return false
        return ![...el.children].some((child) => /^Select an option$/i.test((child.innerText || '').trim()))
      })
      if (textInput) textInput.setAttribute('data-pw-value', 'text')
      if (optionField) optionField.setAttribute('data-pw-value', 'option')
      return { text: Boolean(textInput), option: Boolean(optionField) }
    })
    const useOption = valueKind === 'option' || (valueKind !== 'text' && found.option)

    if (!useOption) {
      expect(found.text, `text value for ${text}`).toBe(true)
      const input = row.locator('[data-pw-value="text"]')
      await input.fill(text, { force: true })
      await expect(input).toHaveValue(text)
      return
    }

    expect(found.option, `option value for ${text}`).toBe(true)
    const optionField = row.locator('[data-pw-value="option"]')
    await optionField.scrollIntoViewIfNeeded()
    await optionField.click({ force: true })
    await this.pause()
    if (valueKind === 'search') {
      await this.page.keyboard.type(text)
      await this.pause()
    }
    const matchers = [exact(text)]
    if (fallbackValue) matchers.push(exact(String(fallbackValue)))
    await pickOption(this.page, matchers)
  }

  async clickAndLeave(buttonName, ruleName) {
    const page = this.page
    const button = page.getByRole('button', { name: buttonName })
    await button.scrollIntoViewIfNeeded()
    await expect(button).toBeEnabled()
    await button.click()
    await expect(page).not.toHaveURL(/\/rule\/add/, { timeout: 30000 })
    await expect(page.getByText(ruleName).first()).toBeVisible()
  }

  publish(ruleName) {
    return this.clickAndLeave(/^Publish$/, ruleName)
  }

  saveDraft(ruleName) {
    return this.clickAndLeave(/^Save Draft$/, ruleName)
  }

  async cancel() {
    const button = this.page.getByRole('button', { name: /^Cancel$/ })
    await button.scrollIntoViewIfNeeded()
    await button.click()
    await expect(this.page).not.toHaveURL(/\/rule\/add/, { timeout: 30000 })
  }

  async expectAllButtons() {
    const page = this.page
    await expect(page.getByRole('button', { name: /^Cancel$/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Save Draft$/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Publish$/ })).toBeVisible()
  }

  async expectEmptyFormValidation() {
    const page = this.page
    const publish = page.getByRole('button', { name: /^Publish$/ })
    await publish.scrollIntoViewIfNeeded()
    await publish.click({ force: true })
    await publish.evaluate((button) => button.closest('form')?.requestSubmit())
    await expect(page).toHaveURL(/\/rule\/add/)
    await expect(page.getByText('Rule name must be at least 2 characters')).toBeVisible()
    await expect(page.getByPlaceholder(/^Rule Name$/i)).toHaveClass(/red/)
  }
}
