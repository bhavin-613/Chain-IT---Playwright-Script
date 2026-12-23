import { expect, test } from '../../common/test.js'
import HostedUiPage from '../pages/HostedUiPage.js'
import { resolveTarget } from '../support/environments.js'

const { addonsSupported, authSupported, apiUrl } = resolveTarget(process.env.TARGET || 'dev')
const homeHeading = authSupported ? 'Sign in' : 'Invitation required'

// The app accepts invite codes up to 64 characters and never accepts a token.
test.describe('Hosted UI invitation links', () => {
  test('treats an empty code as no invitation', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/?code=')
    await expect(hosted.heading(homeHeading)).toBeVisible()
  })

  test('treats a blank code as no invitation', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/?code=%20%20')
    await expect(hosted.heading(homeHeading)).toBeVisible()
  })

  test('accepts a code of exactly 64 characters', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open(`/?code=${'a'.repeat(64)}`)
    await expect(hosted.heading("You're invited to verify")).toBeVisible()
  })

  test('rejects a code of 65 characters', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open(`/?code=${'a'.repeat(65)}`)
    await expect(hosted.heading("This link can't be used")).toBeVisible()
    await expect(page.getByText('Invalid invitation link')).toBeVisible()
  })

  test('rejects a short code that looks like a token', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/?code=eyJabc.def')
    await expect(hosted.heading("This link can't be used")).toBeVisible()
  })

  test('opens the invitation from the /invite/<code> path', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/invite/qa-short-code')
    await expect(hosted.heading("You're invited to verify")).toBeVisible()
    await expect(page.locator('.sdk-host')).toBeVisible()
  })

  test('rejects a token placed in the /invite/ path', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/invite/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature')
    await expect(hosted.heading("This link can't be used")).toBeVisible()
  })

  test('shows sign-in for /invite/ with no code', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/invite/')
    await expect(hosted.heading(homeHeading)).toBeVisible()
  })

  // A real invitation makes the SDK check the app's origin. The fake code above never reaches that check.
  test('a real invitation code loads without an origin error', async ({ page }) => {
    const code = process.env.HOSTED_TEST_INVITE_CODE
    test.skip(!code, 'Set HOSTED_TEST_INVITE_CODE to a live invitation short code.')
    const hosted = new HostedUiPage(page)
    await hosted.open(`/?code=${code}`)
    await expect(hosted.heading("You're invited to verify")).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Origin Not Registered' })).toHaveCount(0)
  })

  test('shows sign-in for an unknown path', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/does-not-exist')
    await expect(hosted.heading(homeHeading)).toBeVisible()
  })
})

test.describe('Hosted UI without add-ons', () => {
  test.skip(addonsSupported, 'Add-on screens are on for this target.')

  test('does not offer My tasks and ignores the task routes', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    for (const path of ['/', '/tasks', '/?view=tasks']) {
      await hosted.open(path)
      await expect(hosted.heading(homeHeading)).toBeVisible()
      await expect(page.getByRole('button', { name: 'My tasks' })).toHaveCount(0)
      await expect(hosted.heading('My tasks')).toHaveCount(0)
    }
  })

  test('the invitation page does not show the add-on progress steps', async ({ page }) => {
    const hosted = new HostedUiPage(page)
    await hosted.open('/?code=qa-short-code')
    await expect(page.getByRole('list', { name: 'Progress' })).toHaveCount(0)
  })
})

// These call the Hosted UI server directly.
test.describe('Hosted UI server', () => {
  test('reports that the client session is configured', async ({ request }) => {
    const response = await request.get(`${apiUrl}/api/health`)
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.ok).toBe(true)
    expect(body.clientSessionConfigured).toBe(true)
  })

  test('client config returns the client ID and nothing else', async ({ request }) => {
    const response = await request.get(`${apiUrl}/api/hosted-auth/client-config`)
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(Object.keys(body)).toEqual(['clientId'])
    expect(typeof body.clientId).toBe('string')
    expect(body.clientId.length).toBeGreaterThan(0)
  })

  test('client config never includes the client secret', async ({ request }) => {
    const response = await request.get(`${apiUrl}/api/hosted-auth/client-config`)
    const text = (await response.text()).toLowerCase()
    expect(text).not.toContain('secret')
  })

  test('client session only accepts POST', async ({ request }) => {
    const response = await request.get(`${apiUrl}/api/hosted-auth/client-session`)
    expect(response.status()).toBe(404)
  })
})
