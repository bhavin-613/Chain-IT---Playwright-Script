import { faker } from '@faker-js/faker'
import { test, expect } from '../../common/test.js'
import { log } from '../../common/dom.js'
import { readJson, writeJson } from '../../common/files.js'
import { loadApplicationCredentials } from '../support/credentials.js'
import {
  NAME_SLUG,
  SCHEMA_REGISTRY_SLUG,
  VDT_SCOPES,
  readEntityId,
  readRecords,
  readToken,
  requestApi,
  selectNamedRegistry,
  selectRegistryWithSlugs,
} from '../support/vdtApi.js'
import { beginApiReport, publishApiReport } from '../support/apiReport.js'
import { expectNonEmptyArray, expectNonEmptyString } from '../support/assertions.js'
import { currentTarget, projectPath } from '../support/target.js'

test.describe('VDT test', () => {
  test.beforeEach(() => {
    log(`Environment: ${currentTarget().name}`)
  })

  test('runs the VDT API flow with the stored application credentials', async ({ request }) => {
    const target = currentTarget()
    const nameValue = `name_oeig_${faker.string.alphanumeric(6).toLowerCase()}`
    const attributesData = (value) => ({
      ...(state.schemaSlug ? { [state.schemaSlug]: state.registryId } : {}),
      [state.nameSlug]: value,
    })
    const updatedName = `${nameValue}_updated`
    const state = { startedAt: new Date().toISOString() }
    beginApiReport({
      startedAt: state.startedAt,
      environment: target.name,
      reportPath: target.reportPath,
    })

    const credentials = loadApplicationCredentials()
    const tokenBody = await requestApi(request, {
      method: 'POST',
      path: '/public-api/v1/auth/token',
      title: 'Generate token',
      body: {
        orgId: credentials.orgId,
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
        scopes: VDT_SCOPES,
      },
    })

    state.token = readToken(tokenBody)
    expectNonEmptyString(state.token, 'access token')

    const listBody = await requestApi(request, {
      method: 'GET',
      path: '/public-api/v1/registries/list',
      title: 'List VDT registries',
      token: state.token,
    })

    const registries = readRecords(listBody)
    expectNonEmptyArray(registries, 'registry list')

    let selected
    if (target.registryPath) {
      const saved = readJson(projectPath(target.registryPath))
      expect(saved, `saved registry at ${target.registryPath}`).toBeTruthy()
      selected = await selectNamedRegistry(request, {
        token: state.token,
        registries,
        registryName: saved.name,
        fieldName: saved.nameField,
      })
    } else {
      const registryId = await selectRegistryWithSlugs(request, {
        token: state.token,
        registries,
        slugs: [NAME_SLUG],
      })
      selected = {
        registryId,
        nameSlug: NAME_SLUG,
        schemaSlug: SCHEMA_REGISTRY_SLUG,
      }
    }

    state.registryId = selected.registryId
    state.nameSlug = selected.nameSlug
    state.schemaSlug = selected.schemaSlug
    expectNonEmptyString(state.registryId, 'registry id')

    const created = await requestApi(request, {
      method: 'POST',
      path: '/public-api/v1/vdt',
      title: 'Create primary VDT',
      token: state.token,
      body: {
        registryId: state.registryId,
        attributesData: attributesData(nameValue),
        options: {
          mint: true,
        },
      },
    })

    state.entityId = readEntityId(created)
    expectNonEmptyString(state.entityId, 'created VDT entity id')

    const listed = await requestApi(request, {
      method: 'GET',
      path: `/public-api/v1/vdt/list/${state.registryId}`,
      title: 'List VDTs',
      token: state.token,
    })

    expect(JSON.stringify(listed), 'listed VDTs').toContain(state.entityId)

    const searchResult = await requestApi(request, {
      method: 'POST',
      path: '/public-api/v1/vdt/search',
      title: 'Search VDT',
      token: state.token,
      body: {
        $page: 1,
        $perPage: 10,
        $orderBy: 'createdAt',
        $order: 'desc',
        registryId: state.registryId,
        filters: [{ attributeSlug: state.nameSlug, value: nameValue }],
      },
    })

    const found = readRecords(searchResult)
    expectNonEmptyArray(found, 'search items')

    const matched = found.find((item) => item.entityId === state.entityId || item.id === state.entityId)
    expect(matched, 'search contains the created VDT').toBeTruthy()
    state.entityId = matched.entityId || state.entityId

    await requestApi(request, {
      method: 'GET',
      path: `/public-api/v1/vdt/${state.entityId}`,
      title: 'Get primary VDT',
      token: state.token,
    })

    await requestApi(request, {
      method: 'POST',
      path: '/public-api/v1/vdt/transfer',
      title: 'Transfer VDT',
      token: state.token,
      body: {
        entityId: state.entityId,
        toOrgId: target.transferToOrgId,
      },
    })

    await requestApi(request, {
      method: 'PATCH',
      path: `/public-api/v1/vdt/${state.entityId}`,
      title: 'Update VDT',
      token: state.token,
      body: {
        registryId: state.registryId,
        attributesData: attributesData(updatedName),
        options: {
          mint: true,
        },
      },
    })

    const burnTarget = await requestApi(request, {
      method: 'POST',
      path: '/public-api/v1/vdt',
      title: 'Create VDT to burn',
      token: state.token,
      body: {
        registryId: state.registryId,
        attributesData: attributesData(`${nameValue}_burn`),
        options: {
          mint: true,
        },
      },
    })

    const burnEntityId = readEntityId(burnTarget)
    expectNonEmptyString(burnEntityId, 'VDT entity id to burn')

    await requestApi(request, {
      method: 'DELETE',
      path: '/public-api/v1/vdt/burn',
      title: 'Burn VDT',
      token: state.token,
      body: {
        entityId: burnEntityId,
        registryId: state.registryId,
      },
    })

    const finishedAt = new Date().toISOString()

    publishApiReport()
    writeJson(projectPath(target.resultPath), {
      registryId: state.registryId,
      entityId: state.entityId,
      name: updatedName,
      savedAt: finishedAt,
    })
  })
})
