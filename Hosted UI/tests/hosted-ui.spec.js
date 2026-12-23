import { expect, test } from '../../common/test.js'
import HostedUiPage from '../pages/HostedUiPage.js'
import { resolveTarget } from '../support/environments.js'

// Add-on screens (My tasks link, progress stepper) exist only in the develop/stage SDKs.
// Production is invite-only (no standalone InitiateAuthFlow sign-in screen).
const { addonsSupported, authSupported } = resolveTarget(process.env.TARGET || 'dev')

test.describe('Hosted UI', () => {
  test('loads ChainIT sign-in on the allowed localhost origin', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/')

    if (authSupported) {
      await expect(hosted.heading('Sign in')).toBeVisible()
      await expect(page.getByText("Use ChainIT's secure hosted sign-in to continue.")).toBeVisible()
      await expect(page.locator('.sdk-host')).toBeVisible()
      if (addonsSupported) {
        await expect(page.getByRole('button', { name: 'My tasks' })).toBeVisible()
      }
    } else {
      await expect(hosted.heading('Invitation required')).toBeVisible()
      await expect(hosted.heading('Invitation link required')).toBeVisible()
      await expect(page.locator('.sdk-host')).toHaveCount(0)
    }
  })

  test('rejects an invitation link that contains a token instead of a short code', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/?code=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature')

    await expect(hosted.heading("This link can't be used")).toBeVisible()
    await expect(page.getByText('This link contains a long token instead of the short invite code.')).toBeVisible()
  })

  test('opens the invitation step for a short code', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/?code=qa-short-code')

    await expect(hosted.heading("You're invited to verify")).toBeVisible()
    if (addonsSupported) {
      await expect(page.getByRole('list', { name: 'Progress' })).toBeVisible()
      await expect(page.getByText('Review invitation')).toBeVisible()
    }
    await expect(page.locator('.sdk-host')).toBeVisible()
  })

  test('opens My tasks from the top bar', async ({ page }) => {
    test.skip(!addonsSupported, 'My tasks is only in the develop SDK with add-on screens')
    const hosted = new HostedUiPage(page)
    await hosted.open('/')
    await page.getByRole('button', { name: 'My tasks' }).click()

    await expect(hosted.heading('My tasks')).toBeVisible()
    await expect(page).toHaveURL(/\/tasks$/)

    await page.getByRole('button', { name: 'Home' }).click()
    await expect(hosted.heading('Sign in')).toBeVisible()
    await expect(page).toHaveURL(/\/$/)
  })
})
