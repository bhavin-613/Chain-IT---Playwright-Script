import { readJson, writeJson } from '../../common/files.js'
import { expectNonEmptyString } from './assertions.js'
import { currentTarget, projectPath } from './target.js'

function credentialsPath() {
  return projectPath(currentTarget().credentialsPath)
}

export function loadApplicationCredentials() {
  const credentials = readJson(credentialsPath())
  expectNonEmptyString(credentials?.orgId, 'stored org id')
  expectNonEmptyString(credentials?.clientId, 'stored client id')
  expectNonEmptyString(credentials?.clientSecret, 'stored client secret')
  return credentials
}

const FIELD_NAMES = {
  orgId: ['orgId', 'organizationId', 'organisationId', 'org_id'],
  clientId: ['clientId', 'client_id'],
  clientSecret: ['clientSecret', 'client_secret', 'clientSecrete'],
}

let captured = null
let recorder = null

function asObject(body) {
  if (!body) return null
  if (typeof body === 'object') return body
  if (typeof body !== 'string') return null

  try {
    return JSON.parse(body)
  } catch {
    return null
  }
}

function findValue(value, names, depth = 0) {
  if (!value || depth > 6) return undefined

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findValue(item, names, depth + 1)
      if (found) return found
    }
    return undefined
  }

  if (typeof value !== 'object') return undefined

  for (const name of names) {
    if (typeof value[name] === 'string' && value[name]) return value[name]
  }

  for (const child of Object.values(value)) {
    const found = findValue(child, names, depth + 1)
    if (found) return found
  }

  return undefined
}

function extractCredentials(body) {
  const parsed = asObject(body)
  if (!parsed) return null

  return {
    orgId: findValue(parsed, FIELD_NAMES.orgId),
    clientId: findValue(parsed, FIELD_NAMES.clientId),
    clientSecret: findValue(parsed, FIELD_NAMES.clientSecret),
  }
}

async function rememberResponse(response) {
  const type = response.request().resourceType()
  if (type !== 'xhr' && type !== 'fetch') return

  const body = await response.text().catch(() => null)
  const found = extractCredentials(body)
  if (!found) return

  captured = {
    orgId: found.orgId || captured?.orgId,
    clientId: found.clientId || captured?.clientId,
    clientSecret: found.clientSecret || captured?.clientSecret,
  }
}

function stopRecording() {
  if (!recorder) return Promise.resolve()
  const { page, listener, pending } = recorder
  page.off('response', listener)
  recorder = null
  return Promise.all(pending)
}

export async function rememberApplicationCredentials(page) {
  await stopRecording()
  captured = null
  const pending = new Set()
  const listener = (response) => {
    const work = rememberResponse(response).finally(() => pending.delete(work))
    pending.add(work)
  }
  page.on('response', listener)
  recorder = { page, listener, pending }
}

export async function saveApplicationCredentials({ bodies = [], appId, appName } = {}) {
  // Response bodies are read asynchronously; let the in-flight reads finish first.
  await stopRecording()
  const credentials = { ...captured }

  for (const body of bodies) {
    const found = extractCredentials(body)
    if (!found) continue
    credentials.orgId = found.orgId || credentials.orgId
    credentials.clientId = found.clientId || credentials.clientId
    credentials.clientSecret = found.clientSecret || credentials.clientSecret
  }

  const responseKeys = bodies
    .filter((body) => body && typeof body === 'object')
    .flatMap((body) => Object.keys(body))

  expectNonEmptyString(credentials.orgId, 'org id')
  expectNonEmptyString(credentials.clientId, `client id. Response keys: ${responseKeys.join(', ')}`)
  expectNonEmptyString(credentials.clientSecret, `client secret. Response keys: ${responseKeys.join(', ')}`)

  writeJson(credentialsPath(), {
    appId,
    appName,
    orgId: credentials.orgId,
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
    savedAt: new Date().toISOString(),
  })
}
