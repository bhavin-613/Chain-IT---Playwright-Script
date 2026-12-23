import { writeText } from '../../common/files.js'
import { currentTarget, projectPath } from './target.js'

function cell(value) {
  return String(value ?? '')
    .replace(/\|/g, '/')
    .replace(/\s+/g, ' ')
    .trim()
}

function section(title, fields) {
  const lines = [`### ${title}`, '', '| Field | Value |', '| --- | --- |']
  Object.entries(fields || {}).forEach(([field, value]) => {
    lines.push(`| ${cell(field)} | ${cell(value)} |`)
  })
  lines.push('')
  return lines
}

export function renderAgeReport(flows) {
  const lines = ['# AgeApp PWA E2E', '', `Completed: ${new Date().toISOString()}`, '']
  flows.forEach((flow) => {
    lines.push(`## ${flow.title}`, '')
    lines.push(`- Rule name: ${flow.ruleName}`)
    lines.push(`- Event name: ${flow.eventName}`)
    lines.push(`- Report name: ${flow.reportName}`)
    lines.push(`- Scan result: ${flow.scanResult}`)
    lines.push(`- Report result: ${flow.reportResult}`)
    lines.push(`- Transaction ID: ${flow.audit.transactionId || ''}`)
    lines.push(`- Transaction date: ${flow.audit.transactionDate || ''}`)
    lines.push(`- Event dates: ${flow.startDate} to ${flow.endDate}`)
    lines.push('')
    const bugs = flow.audit.bugs || []
    if (bugs.length) {
      lines.push('### Bugs', '')
      bugs.forEach((bug) => {
        lines.push(`- **Bug:** ${bug}`)
      })
      lines.push('')
    }
    lines.push('### Rule', '')
    flow.groups.flat().forEach((condition) => {
      lines.push(`- ${condition.attribute} ${condition.operator} ${condition.value}`)
    })
    lines.push('')
    lines.push(...section('Who', flow.audit.who))
    lines.push(...section('What', flow.audit.what))
    lines.push(...section('When', flow.audit.when))
    lines.push(...section('Where', flow.audit.where))
  })
  return `${lines.join('\n')}\n`
}

export function writeAgeReport(flows) {
  const { name } = currentTarget()
  const file = name === 'dev' ? 'results/age-app-pwa-e2e.md' : `results/${name}/age-app-pwa-e2e.md`
  writeText(projectPath(file), renderAgeReport(flows))
}
