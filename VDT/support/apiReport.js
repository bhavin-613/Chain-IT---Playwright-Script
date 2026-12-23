import { writeText } from '../../common/files.js'
import { projectPath } from './target.js'

const entries = []
let reportContext = null

function passedStatus(status) {
  return status === 200 || status === 201
}

const SECRET_KEYS = new Set([
  'clientSecret',
  'client_secret',
  'clientSecrete',
  'accessToken',
  'access_token',
  'token',
  'refreshToken',
  'refresh_token',
  'idToken',
  'id_token',
])

export function beginApiReport(context) {
  entries.length = 0
  reportContext = context
}

export function clearApiReport() {
  entries.length = 0
  reportContext = null
}

export function recordApiCall(entry) {
  entries.push(entry)
}

function redact(value) {
  if (Array.isArray(value)) return value.map(redact)
  if (!value || typeof value !== 'object') return value

  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, SECRET_KEYS.has(key) ? '[redacted]' : redact(child)]),
  )
}

function jsonBlock(value) {
  const rendered = value === undefined ? 'No body' : JSON.stringify(redact(value), null, 2)
  return `\`\`\`json\n${rendered}\n\`\`\``
}

export function renderApiReport({ startedAt, finishedAt, environment }) {
  const failed = entries.find((entry) => !passedStatus(entry.status))
  const passed = entries.length > 0 && !failed
  const lines = [
    '# VDT API test report',
    '',
    `- Result: ${passed ? 'PASS' : 'FAIL'}`,
    `- Environment: ${environment || 'stage'}`,
    `- Started: ${startedAt}`,
    `- Finished: ${finishedAt}`,
    `- API calls: ${entries.length}`,
    `- Passed calls: ${entries.filter((entry) => passedStatus(entry.status)).length}`,
    `- Failed calls: ${entries.filter((entry) => !passedStatus(entry.status)).length}`,
    failed ? `- Failed at: ${failed.title} (${failed.method} ${failed.path}) returned ${failed.status}` : '- Failed at: none',
    '',
    'Client secrets and access tokens are redacted.',
    '',
    '## Summary',
    '',
    '| # | Step | Method | Endpoint | Result | Status | Time |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...entries.map((entry, index) => {
      const result = passedStatus(entry.status) ? 'PASS' : 'FAIL'
      return `| ${index + 1} | ${entry.title} | ${entry.method} | \`${entry.path}\` | ${result} | ${entry.status} | ${entry.durationMs} ms |`
    }),
    '',
  ]

  entries.forEach((entry, index) => {
    lines.push(
      `## ${index + 1}. ${entry.title}`,
      '',
      `- Result: ${passedStatus(entry.status) ? 'PASS' : 'FAIL'}`,
      `- Method: \`${entry.method}\``,
      `- URL: \`${entry.url}\``,
      `- Status: ${entry.status}`,
      `- Time: ${entry.durationMs} ms`,
      `- Authorization: ${entry.authorized ? 'Bearer [redacted]' : 'None'}`,
      '',
      '### Request body',
      '',
      jsonBlock(entry.requestBody),
      '',
      '### Response body',
      '',
      jsonBlock(entry.responseBody),
      '',
    )
  })

  return `${lines.join('\n')}\n`
}

export function publishApiReport() {
  if (!reportContext?.reportPath) return

  writeText(
    projectPath(reportContext.reportPath),
    renderApiReport({
      startedAt: reportContext.startedAt,
      finishedAt: new Date().toISOString(),
      environment: reportContext.environment,
    }),
  )
}
