import { expect } from '@playwright/test'
import { publishApiReport, recordApiCall } from './apiReport.js'
import { expectNonEmptyString } from './assertions.js'
import { currentTarget } from './target.js'

const TOKEN_KEYS = ['accessToken', 'access_token', 'token']
const LIST_KEYS = ['items', 'data', 'registries', 'results', 'records', 'list', 'vdts']

export const VDT_SCOPES = ['vdt.read', 'vdt.write', 'vdt.burn', 'vdt.transfer']

export const NAME_SLUG = 'vdt_oeig_what_nameoeig'
export const SCHEMA_REGISTRY_SLUG = 'vdt_oeig_what_vdt_schema_registry_id'

function findString(value, keys, depth = 0) {
  if (!value || depth > 6 || typeof value !== 'object') return undefined

  for (const key of keys) {
    if (typeof value[key] === 'string' && value[key]) return value[key]
  }

  for (const child of Object.values(value)) {
    const found = findString(child, keys, depth + 1)
    if (found) return found
  }

  return undefined
}

export function readToken(body) {
  return findString(body, TOKEN_KEYS)
}

export function readEntityId(body) {
  return findString(body, ['entityId', 'vdtId', 'id'])
}

export function readRegistryId(record) {
  return record?.registryId || record?.id
}

function timestamp(record) {
  const raw = record?.createdAt || record?.created_at || record?.updatedAt || record?.updated_at
  const time = Date.parse(raw)
  return Number.isNaN(time) ? null : time
}

export function readRecords(body) {
  if (Array.isArray(body)) return body
  if (!body || typeof body !== 'object') return []

  for (const key of LIST_KEYS) {
    if (Array.isArray(body[key])) return body[key]
    if (body[key] && Array.isArray(body[key].items)) return body[key].items
  }

  return []
}

export function latestRecord(records) {
  const ordered = recordsByLatest(records)
  return ordered[0]
}

export function recordsByLatest(records) {
  return [...records].sort((left, right) => {
    const leftTime = timestamp(left)
    const rightTime = timestamp(right)
    if (leftTime === null && rightTime === null) return 0
    if (leftTime === null) return 1
    if (rightTime === null) return -1
    return rightTime - leftTime
  })
}

export function collectSlugs(value, slugs = [], depth = 0) {
  if (!value || depth > 8) return slugs
  if (Array.isArray(value)) {
    value.forEach((item) => collectSlugs(item, slugs, depth + 1))
    return slugs
  }
  if (typeof value !== 'object') return slugs
  if (typeof value.slug === 'string') slugs.push(value.slug)
  Object.values(value).forEach((child) => collectSlugs(child, slugs, depth + 1))
  return slugs
}

export function readAttributes(body) {
  const version = body?.data?.version || body?.version
  return Array.isArray(version?.attributes) ? version.attributes : []
}

export async function selectNamedRegistry(request, { token, registries, registryName, fieldName }) {
  const match = recordsByLatest(registries).find((record) => {
    return (record?.version?.name || record?.name) === registryName
  })
  expect(match, `registry named ${registryName}`).toBeTruthy()
  const registryId = readRegistryId(match)

  const body = await requestApi(request, {
    method: 'GET',
    path: `/public-api/v1/registries/${registryId}`,
    title: 'Get registry',
    token,
  })
  const attributes = readAttributes(body)
  const field = attributes.find((attribute) => attribute.name === fieldName)
  expectNonEmptyString(field?.slug, `slug for ${fieldName}`)
  const schema = attributes.find((attribute) => /vdt_schema_registry_id$/.test(attribute.slug))

  return {
    registryId,
    nameSlug: field.slug,
    schemaSlug: schema?.slug,
  }
}

export async function selectRegistryWithSlugs(request, { token, registries, slugs }) {
  const ordered = recordsByLatest(registries)

  for (let index = 0; ; index += 1) {
    expect(ordered[index], `registry containing ${slugs.join(', ')}`).toBeTruthy()
    const registryId = readRegistryId(ordered[index])

    const body = await requestApi(request, {
      method: 'GET',
      path: `/public-api/v1/registries/${registryId}`,
      title: 'Get registry',
      token,
    })
    const found = collectSlugs(body)
    if (slugs.every((slug) => found.includes(slug))) return registryId
  }
}

async function responseBody(response) {
  const text = await response.text()
  if (!text) return text
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export async function requestApi(request, { title, method, path, token, body }) {
  const started = Date.now()
  const url = `${currentTarget().apiOrigin}${path}`

  const response = await request.fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { data: body }),
    failOnStatusCode: false,
    timeout: 240000,
  })
  const status = response.status()
  const parsed = await responseBody(response)

  recordApiCall({
    title: title || `${method} ${path}`,
    method,
    path,
    url,
    status,
    durationMs: Date.now() - started,
    authorized: Boolean(token),
    requestBody: body,
    responseBody: parsed,
  })

  publishApiReport()
  expect([200, 201], `${method} ${path} ${JSON.stringify(parsed)}`).toContain(status)
  return parsed
}
