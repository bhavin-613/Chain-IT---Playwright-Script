import { expect, test } from '../../common/test.js'
import InvitationPage from '../pages/InvitationPage.js'
import { resolveTarget } from '../support/environments.js'

const { name: targetName } = resolveTarget(process.env.TARGET || 'dev')

const customer = {
  firstName: 'Playwright',
  lastName: 'Invite',
  email: 'playwright.invite@example.com',
  phone: '9904512365',
  message: 'Please complete verification',
  payer: 'Invitee',
  startDate: '2026-11-19',
}

test.describe('M2M KYC invitation', () => {
  test('reviews customer details before anything is sent', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.review()

    await expect(invitation.confirmation()).toBeVisible()
    await expect(page.getByText('Playwright Invite')).toBeVisible()
    await expect(page.getByText(customer.email)).toBeVisible()
    await expect(page.getByText(customer.phone)).toBeVisible()
    await expect(page.getByText(customer.message)).toBeVisible()
    await expect(page.getByText('invitee')).toBeVisible()
    await expect(page.getByText(customer.startDate)).toBeVisible()

    await invitation.back()
    await expect(page.getByRole('heading', { name: 'Send a KYC invitation' })).toBeVisible()
    await expect(page.getByLabel('First name')).toHaveValue(customer.firstName)
  })

  test('requires a duration before reviewing an addon that needs one', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')
    await invitation.review()

    await expect(page.getByRole('alert')).toHaveText('Choose a duration for Bank statements.')
    await expect(invitation.confirmation()).toHaveCount(0)
  })

  test('names every addon that still needs a duration', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')
    await invitation.selectAddon('PEP check')
    await invitation.selectAddon('Criminal background check')
    await invitation.selectDuration('All time', 'Criminal background check')
    await invitation.review()

    // PEP check needs no duration and the criminal check already has one.
    await expect(page.getByRole('alert')).toHaveText('Choose a duration for Bank statements.')

    await invitation.unselectAddon('Bank statements')
    await invitation.selectAddon('Bank statements')
    await invitation.unselectAddon('Criminal background check')
    await invitation.selectAddon('Criminal background check')
    await invitation.review()
    await expect(page.getByRole('alert')).toHaveText('Choose a duration for Bank statements, Criminal background check.')
    await expect(invitation.confirmation()).toHaveCount(0)
  })

  test('sends several addons in one request, each with its own settings', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')
    await invitation.selectAddon('Criminal background check')
    await invitation.selectAddon('PEP check')

    await expect(invitation.addonCard('Bank statements')).toBeVisible()
    await expect(invitation.addonCard('Criminal background check')).toBeVisible()
    await expect(invitation.addonCard('PEP check')).toBeVisible()
    // The reason belongs to the criminal check only.
    await expect(page.getByLabel('Reason for request')).toHaveCount(1)

    await invitation.selectDuration('Past six months', 'Bank statements')
    await invitation.selectDuration('Last seven years', 'Criminal background check')
    await invitation.fillReason('Employment screening', 'Criminal background check')
    await invitation.review()

    await expect(invitation.confirmation()).toBeVisible()
    await expect(page.locator('dt').filter({ hasText: /^Addon$/ })).toHaveCount(3)
    await expect(page.locator('.addon-name')).toHaveText(['Bank statements', 'Criminal background check', 'PEP check'])
    await expect(page.getByText('Duration: Past six months')).toBeVisible()
    await expect(page.getByText('Duration: Last seven years')).toBeVisible()
    await expect(page.getByText('Reason: Employment screening')).toBeVisible()

    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons).toEqual([
      { addonType: 'BANK_STATEMENTS', metadata: { duration: 'pastSixMonths', customDuration: '', reasonForRequest: '' } },
      {
        addonType: 'CRIMINAL_BACKGROUND_CHECK',
        metadata: { duration: 'lastSevenYears', customDuration: '', reasonForRequest: 'Employment screening' },
      },
      { addonType: 'PEP_CHECK', metadata: { duration: '', customDuration: '', reasonForRequest: '' } },
    ])
    await expect(page.getByText('Addons sent: Bank statements, Criminal background check, PEP check.')).toBeVisible()
  })

  test('an addon that is unticked is not sent', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')
    await invitation.selectDuration('Last month', 'Bank statements')
    await invitation.selectAddon('SSN verification')
    await invitation.unselectAddon('Bank statements')

    await expect(invitation.addonCard('Bank statements')).toHaveCount(0)
    await invitation.review()
    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons).toEqual([
      { addonType: 'SSN_VERIFICATION', metadata: { duration: '', customDuration: '', reasonForRequest: '' } },
    ])
  })

  test('bank statements offer a duration only and do not collect a reason', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Bank statements')

    const duration = invitation.duration()
    await expect(duration.locator('option')).toHaveText([
      'Select duration',
      'Last month',
      'Past two months',
      'Past six months',
    ])
    await expect(page.getByLabel('Reason for request')).toHaveCount(0)
    await expect(page.getByText('Bank statements accepts a duration only.')).toBeVisible()

    await invitation.selectDuration('Last month')
    await invitation.review()
    await expect(page.getByText('Bank statements')).toBeVisible()
    await expect(page.getByText('Last month')).toBeVisible()

    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons).toEqual([
      {
        addonType: 'BANK_STATEMENTS',
        metadata: { duration: 'lastMonth', customDuration: '', reasonForRequest: '' },
      },
    ])
    expect(posted.payer).toBe('invitee')
    expect(posted.startDate).toBe(customer.startDate)
    expect(posted.message).toBe(customer.message)
  })

  test('criminal background check includes the duration and reason', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('Criminal background check')
    await expect(page.getByLabel('Reason for request')).toBeVisible()
    await invitation.selectDuration('All time')
    await invitation.fillReason('Employment screening')
    await invitation.review()

    await expect(page.getByText('Criminal background check')).toBeVisible()
    await expect(page.getByText('All time')).toBeVisible()
    await expect(page.getByText('Employment screening')).toBeVisible()

    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons[0]).toMatchObject({
      addonType: 'CRIMINAL_BACKGROUND_CHECK',
      metadata: { duration: 'allTime', reasonForRequest: 'Employment screening' },
    })
  })

  test('PEP check sends the addon type without duration or reason fields', async ({ page }) => {
    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer(customer)
    await invitation.selectAddon('PEP check')

    await expect(invitation.duration()).toHaveCount(0)
    await expect(page.getByLabel('Reason for request')).toHaveCount(0)
    await expect(page.getByText('This addon is still limited in development.')).toBeVisible()

    await invitation.review()
    const posted = await invitation.sendAndCapture(customer)
    expect(posted.addons).toEqual([
      {
        addonType: 'PEP_CHECK',
        metadata: { duration: '', customDuration: '', reasonForRequest: '' },
      },
    ])
  })

  test('sends a live invitation when M2M_INVITE_EMAIL is set', async ({ page }) => {
    const email = process.env.M2M_INVITE_EMAIL
    test.skip(!email, 'Set M2M_INVITE_EMAIL to send a real invitation through ChainIT.')
    // A live send in production creates a real invitation for a real person, so it needs a separate opt-in.
    test.skip(
      targetName === 'production' && process.env.M2M_ALLOW_PROD_LIVE_INVITE !== '1',
      'Set M2M_ALLOW_PROD_LIVE_INVITE=1 to send a real invitation in production.',
    )

    const invitation = new InvitationPage(page)
    await invitation.open()
    await invitation.fillCustomer({ ...customer, email, message: 'Playwright live invite' })
    await invitation.selectAddon('Bank statements')
    await invitation.selectDuration('Last month')
    await invitation.review()
    await page.getByRole('button', { name: 'Send invitation' }).click()

    await expect(page.getByRole('heading', { name: 'Invitation requested' })).toBeVisible({ timeout: 60000 })
    await expect(page.locator('strong', { hasText: email })).toBeVisible()
    await expect(page.locator('.match--bad')).toHaveCount(0)
  })
})
