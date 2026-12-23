import { expect, test } from '../../common/test.js'
import InvitationPage from '../pages/InvitationPage.js'
import { currentTarget } from '../support/target.js'

const customer = {
  firstName: 'Playwright',
  lastName: 'Invite',
  email: 'playwright.invite@example.com',
  phone: '9904512365',
  message: 'Please complete verification',
  payer: 'Invitee',
  startDate: '2026-11-19',
}

// Same shape the local API returns after ChainIT accepts an invitation.
function inviteReply(invite, { fieldOverrides = {}, ...extra } = {}) {
  const fields = ['email', 'firstName', 'lastName', 'phone']
  return {
    invite: { status: 'pending', inviteCode: 'pw-test-code', email: invite.email },
    fieldCheck: fields.map((field) => ({
      field,
      sent: invite[field],
      stored: invite[field],
      matches: true,
      ...fieldOverrides[field],
    })),
    addonsSent: [],
    omitted: [],
    ...extra,
  }
}

async function reachConfirmation(page) {
  const invitation = new InvitationPage(page)
  await invitation.open()
  await invitation.fillCustomer(customer)
  await invitation.review()
  await expect(invitation.confirmation()).toBeVisible()
  return invitation
}

test.describe('M2M form rules', () => {
  test('does not move on when the required fields are empty', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.review()

    await expect(invitation.confirmation()).toHaveCount(0)
    const missing = await page.getByLabel('First name').evaluate((el) => el.validity.valueMissing)
    expect(missing).toBe(true)
  })

  test('does not move on when the email is not a valid address', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer({ ...customer, email: 'not-an-email' })
    await invitation.review()

    await expect(invitation.confirmation()).toHaveCount(0)
    const badType = await page.getByLabel('Email address').evaluate((el) => el.validity.typeMismatch)
    expect(badType).toBe(true)
  })

  for (const phone of ['12345', 'abcdefghij', '99045123']) {
    test(`does not move on when the mobile number is "${phone}"`, async ({ page }) => {
      const invitation = new InvitationPage(page)
      await invitation.open()
      await invitation.fillCustomer({ ...customer, phone })
      await invitation.review()

      await expect(invitation.confirmation()).toHaveCount(0)
      const badPattern = await page.getByLabel('Mobile number').evaluate((el) => el.validity.patternMismatch)
      expect(badPattern).toBe(true)
    })
  }

  test('stops the mobile number at 10 digits while typing', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    const phone = page.getByLabel('Mobile number')
    await phone.pressSequentially('990451236599')
    await expect(phone).toHaveValue('9904512365')
  })

  test('keeps the add-on and duration when going back from the review', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')
    await invitation.selectDuration('Last month')
    await invitation.review()
    await invitation.back()

    await expect(invitation.addon('Bank statements')).toBeChecked()
    await expect(invitation.duration()).toHaveValue('lastMonth')
  })

  test('keeps every addon and its settings when going back from the review', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')
    await invitation.selectDuration('Past two months', 'Bank statements')
    await invitation.selectAddon('Criminal background check')
    await invitation.selectDuration('Last five years', 'Criminal background check')
    await invitation.fillReason('Employment screening', 'Criminal background check')
    await invitation.review()
    await invitation.back()

    await expect(invitation.addon('Bank statements')).toBeChecked()
    await expect(invitation.addon('Criminal background check')).toBeChecked()
    await expect(invitation.duration('Bank statements')).toHaveValue('pastTwoMonths')
    await expect(invitation.duration('Criminal background check')).toHaveValue('lastFiveYears')
    await expect(invitation.reason('Criminal background check')).toHaveValue('Employment screening')
  })

  test('addons keep separate settings and reset when they are unticked', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.selectAddon('Criminal background check')
    await invitation.selectDuration('All time', 'Criminal background check')
    await invitation.fillReason('Employment screening', 'Criminal background check')

    // A second addon starts blank and does not inherit "All time", which is not a bank statement duration.
    await invitation.selectAddon('Bank statements')
    await expect(invitation.duration('Bank statements')).toHaveValue('')
    await expect(invitation.reason('Bank statements')).toHaveCount(0)
    await invitation.selectDuration('Last month', 'Bank statements')
    await expect(invitation.duration('Criminal background check')).toHaveValue('allTime')

    await invitation.selectAddon('PEP check')
    await expect(invitation.duration('PEP check')).toHaveCount(0)

    // Unticking throws the settings away, so they must not come back when it is ticked again.
    await invitation.unselectAddon('Criminal background check')
    await invitation.selectAddon('Criminal background check')
    await expect(invitation.duration('Criminal background check')).toHaveValue('')
    await expect(invitation.reason('Criminal background check')).toHaveValue('')
    await expect(invitation.duration('Bank statements')).toHaveValue('lastMonth')
  })

  test('custom months are asked for per addon and sent only with that addon', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Criminal background check')
    await invitation.selectAddon('Bank statements')
    await invitation.selectDuration('Last month', 'Bank statements')
    await invitation.selectDuration('Custom number of months', 'Criminal background check')
    await expect(page.getByLabel('Custom months')).toHaveCount(1)
    await invitation.addonCard('Criminal background check').getByLabel('Custom months').fill('9')
    await invitation.review()

    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons).toEqual([
      { addonType: 'CRIMINAL_BACKGROUND_CHECK', metadata: { duration: 'custom', customDuration: '9', reasonForRequest: '' } },
      { addonType: 'BANK_STATEMENTS', metadata: { duration: 'lastMonth', customDuration: '', reasonForRequest: '' } },
    ])
  })

  test('custom duration asks for months and sends them', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Criminal background check')
    await expect(page.getByLabel('Custom months')).toHaveCount(0)
    await invitation.selectDuration('Custom number of months')
    await page.getByLabel('Custom months').fill('6')
    await invitation.review()

    await expect(page.getByText('Custom number of months (6)')).toBeVisible()
    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons[0]).toMatchObject({
      addonType: 'CRIMINAL_BACKGROUND_CHECK',
      metadata: { duration: 'custom', customDuration: '6' },
    })
  })

  test('leaves blank optional fields out of the review and sends no add-on', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer({ ...customer, message: '', payer: '', startDate: '' })
    await invitation.review()

    for (const label of ['Message', 'Payer', 'Start date', 'Addon', 'Duration']) {
      await expect(page.locator('dt').filter({ hasText: new RegExp(`^${label}$`) })).toHaveCount(0)
    }

    const posted = await invitation.sendAndCapture(customer)
    expect(posted).not.toHaveProperty('addons')
    expect(posted.message).toBe('')
    expect(posted.payer).toBe('')
    expect(posted.startDate).toBe('')
  })
})

test.describe('M2M send results (API stubbed, nothing reaches ChainIT)', () => {
  test('shows ChainIT\'s message when the invitation is refused', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    const calls = await invitation.stubInvite({
      status: 400,
      body: { message: 'Mobile number must contain exactly 10 digits.' },
    })
    await invitation.sendButton().click()

    await expect(page.getByRole('alert')).toHaveText('Mobile number must contain exactly 10 digits.')
    await expect(page.getByRole('heading', { name: 'Invitation requested' })).toHaveCount(0)
    await expect(invitation.confirmation()).toBeVisible()
    await expect(invitation.sendButton()).toBeEnabled()
    expect(calls.count).toBe(1)
  })

  test('shows a server failure and lets the user try again', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    await invitation.stubInvite({
      status: 500,
      body: { message: 'ChainIT could not create the invitation.' },
    })
    await invitation.sendButton().click()

    await expect(page.getByRole('alert')).toHaveText('ChainIT could not create the invitation.')
    await expect(invitation.sendButton()).toHaveText('Send invitation')
    await expect(invitation.sendButton()).toBeEnabled()
  })

  test('falls back to a generic message when the reply is not JSON', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    await invitation.stubInvite({ status: 502, contentType: 'text/plain', body: 'Bad gateway' })
    await invitation.sendButton().click()

    await expect(page.getByRole('alert')).toHaveText('The request could not be completed.')
    await expect(page.getByRole('heading', { name: 'Invitation requested' })).toHaveCount(0)
  })

  test('flags a stored value that does not match what was sent', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    await invitation.stubInvite({
      body: inviteReply(customer, { fieldOverrides: { phone: { stored: '1111111111', matches: false } } }),
    })
    await invitation.sendButton().click()

    await expect(page.getByRole('heading', { name: 'Invitation requested' })).toBeVisible()
    await expect(page.locator('.match--bad')).toHaveCount(1)
    await expect(page.locator('.match--bad')).toHaveText('Does not match')
    await expect(page.locator('.match--ok')).toHaveCount(3)
    await expect(page.getByText('Sent 9904512365 · Stored 1111111111')).toBeVisible()
  })

  test('warns when ChainIT created the invite but could not return it', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    const unverified = { stored: null, matches: false }
    await invitation.stubInvite({
      body: inviteReply(customer, {
        fieldOverrides: { email: unverified, firstName: unverified, lastName: unverified, phone: unverified },
        verificationError: 'ChainIT created the invite but did not return it for verification.',
      }),
    })
    await invitation.sendButton().click()

    await expect(page.getByRole('alert')).toHaveText('ChainIT created the invite but did not return it for verification.')
    await expect(page.locator('.match--bad')).toHaveCount(4)
    await expect(page.getByText('Stored blank').first()).toBeVisible()
  })

  test('shows add-on fields that were left out of the request', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    const note = 'PEP_CHECK does not accept addon metadata, so only the addon type was sent.'
    await invitation.stubInvite({ body: inviteReply(customer, { omitted: [note] }) })
    await invitation.sendButton().click()

    await expect(page.getByText(note)).toBeVisible()
  })

  test('blocks a second send while the first one is still running', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    const calls = await invitation.stubInvite({ body: inviteReply(customer), delayMs: 1500 })
    await invitation.sendButton().click()

    await expect(invitation.sendButton()).toBeDisabled()
    await expect(invitation.sendButton()).toHaveText('Sending…')
    await expect(page.getByRole('heading', { name: 'Invitation requested' })).toBeVisible()
    expect(calls.count).toBe(1)
  })

  test('starts a clean form from "Invite another customer"', async ({ page }) => {
    const invitation = await reachConfirmation(page)
    await invitation.stubInvite({ body: inviteReply(customer) })
    await invitation.sendButton().click()
    await page.getByRole('button', { name: 'Invite another customer' }).click()

    await expect(page.getByRole('heading', { name: 'Send a KYC invitation' })).toBeVisible()
    await expect(page.getByLabel('First name')).toHaveValue('')
    await expect(page.getByLabel('Email address')).toHaveValue('')
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
  })
})

// These call the local API directly. It rejects bad input before it asks ChainIT
// for a token, so nothing is sent to ChainIT and no invitation is created.
test.describe('M2M invite API validation', () => {
  const { apiUrl } = currentTarget()
  const base = { firstName: 'Playwright', lastName: 'Invite', email: 'playwright.invite@example.com', phone: '9904512365' }
  const addon = (addonType, metadata = {}) => ({ addons: [{ addonType, metadata }] })

  const refused = [
    ['an empty body', {}, 'Required fields: email, firstName, lastName, phone.'],
    ['only some fields missing', { ...base, email: '', lastName: '' }, 'Required fields: email, lastName.'],
    ['whitespace-only values', { ...base, firstName: '   ' }, 'Required fields: firstName.'],
    ['a mobile number with fewer than 10 digits', { ...base, phone: '12345' }, 'Mobile number must contain exactly 10 digits.'],
    ['a mobile number with letters', { ...base, phone: '99045abcde' }, 'Mobile number must contain exactly 10 digits.'],
    ['an unknown payer', { ...base, payer: 'someone' }, 'Payer must be invitee, inviter, or self.'],
    ['a start date in the wrong format', { ...base, startDate: '19/11/2026' }, 'Start date must use YYYY-MM-DD.'],
    ['an unknown add-on type', { ...base, ...addon('FACE_SCAN') }, 'Addon type is not one of the documented KYC addon types.'],
    [
      'bank statements with a criminal-check duration',
      { ...base, ...addon('BANK_STATEMENTS', { duration: 'allTime' }) },
      'BANK_STATEMENTS duration must be one of: lastMonth, pastTwoMonths, pastSixMonths.',
    ],
    [
      'bank statements with no duration',
      { ...base, ...addon('BANK_STATEMENTS') },
      'BANK_STATEMENTS duration must be one of: lastMonth, pastTwoMonths, pastSixMonths.',
    ],
    [
      'a criminal check with a bank statement duration',
      { ...base, ...addon('CRIMINAL_BACKGROUND_CHECK', { duration: 'lastMonth' }) },
      'CRIMINAL_BACKGROUND_CHECK duration must be one of: allTime, lastFiveYears, lastSevenYears, lastTenYears, custom.',
    ],
    [
      'a later addon with an invalid duration, even when the first one is valid',
      {
        ...base,
        addons: [
          { addonType: 'PEP_CHECK', metadata: {} },
          { addonType: 'BANK_STATEMENTS', metadata: { duration: 'allTime' } },
        ],
      },
      'BANK_STATEMENTS duration must be one of: lastMonth, pastTwoMonths, pastSixMonths.',
    ],
    [
      'a later addon of an unknown type',
      {
        ...base,
        addons: [
          { addonType: 'BANK_STATEMENTS', metadata: { duration: 'lastMonth' } },
          { addonType: 'FACE_SCAN', metadata: {} },
        ],
      },
      'Addon type is not one of the documented KYC addon types.',
    ],
    [
      'negative custom months',
      { ...base, ...addon('CRIMINAL_BACKGROUND_CHECK', { duration: 'custom', customDuration: -1 }) },
      'A custom addon duration must be a whole number of months.',
    ],
    [
      'decimal custom months',
      { ...base, ...addon('CRIMINAL_BACKGROUND_CHECK', { duration: 'custom', customDuration: 2.5 }) },
      'A custom addon duration must be a whole number of months.',
    ],
    [
      'non-numeric custom months',
      { ...base, ...addon('CRIMINAL_BACKGROUND_CHECK', { duration: 'custom', customDuration: 'abc' }) },
      'A custom addon duration must be a whole number of months.',
    ],
  ]

  for (const [name, payload, message] of refused) {
    test(`refuses ${name}`, async ({ request }) => {
      const response = await request.post(`${apiUrl}/api/kyc/invite`, { data: payload })
      expect(response.status()).toBe(400)
      expect(await response.json()).toEqual({ message })
    })
  }

  test('refuses a request body larger than 16 KB', async ({ request }) => {
    const response = await request.post(`${apiUrl}/api/kyc/invite`, {
      data: { ...base, message: 'x'.repeat(20000) },
    })
    expect(response.status()).toBe(413)
  })

  test('reports that the server is configured', async ({ request }) => {
    const response = await request.get(`${apiUrl}/api/health`)
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.ok).toBe(true)
    expect(body.configured).toBe(true)
  })
})
