import { test } from '../../common/test.js'

test.describe('template spec', () => {
  test('passes', async ({ page }) => {
    await page.goto('https://example.cypress.io')
  })
})
