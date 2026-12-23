import { faker } from '@faker-js/faker'
import { test } from '../../common/test.js'
import { log } from '../../common/dom.js'
import { writeJson } from '../../common/files.js'
import AdminLoginPage from '../pages/AdminLoginPage.js'
import RegistryPage from '../pages/RegistryPage.js'
import { loadApplicationCredentials } from '../support/credentials.js'
import { currentTarget, projectPath } from '../support/target.js'

test.describe('Stage Admin Portal', () => {
  test.beforeEach(async ({ page }) => {
    log(`Environment: ${currentTarget().name}`)
    loadApplicationCredentials()
    await new AdminLoginPage(page).login()
  })

  test('creates a VDT registry with What fields and deploys it', async ({ page }) => {
    const registryPage = new RegistryPage(page)
    const suffix = faker.string.alphanumeric(4).toLowerCase()
    const registry = {
      name: `VDT ${suffix}`,
      description: `Registry ${suffix} for VDT tests`,
      fields: [
        { name: `name_${suffix}`, description: `Name ${suffix}`, type: 'String' },
        { name: `date_${suffix}`, description: `Date ${suffix}`, type: 'Date' },
        { name: `phone_${suffix}`, description: `Phone ${suffix}`, type: 'Number' },
      ],
    }

    await registryPage.openRegistryManagement()
    await registryPage.clickCreateRegistry()
    await registryPage.fillVdtInfo(registry.name, registry.description)

    for (const field of registry.fields) {
      await registryPage.addWhatField(field)
    }

    await registryPage.clickContinue()
    await registryPage.verifyReview(registry)
    await registryPage.deployVdt()

    const target = currentTarget()
    if (!target.registryPath) return

    writeJson(projectPath(target.registryPath), {
      name: registry.name,
      nameField: registry.fields[0].name,
      savedAt: new Date().toISOString(),
    })
  })
})
