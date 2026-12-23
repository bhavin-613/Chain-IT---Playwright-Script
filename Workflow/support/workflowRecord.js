import { readJson, writeJson } from '../../common/files.js'
import { currentTarget, projectPath } from './target.js'

function recordFile() {
  return projectPath(currentTarget().recordPath)
}

/**
 * Unique workflow name: the base name plus a two-digit counter, e.g. "Schedule trigger - mail 32".
 * The counter is shared across runs and saved before the workflow is created, so a run that
 * fails midway never reuses a number and names never repeat.
 */
export function reserveWorkflowName(baseName) {
  const record = readJson(recordFile(), {})
  const number = (record.lastNumber ?? 0) + 1
  writeJson(recordFile(), { ...record, lastNumber: number, reservedAt: new Date().toISOString() })
  return `${baseName} ${String(number).padStart(2, '0')}`
}

/** Details of the last workflow created in this environment (name, folder, schedule). */
export function loadLastCreated() {
  return readJson(recordFile(), {}).lastCreated
}

/** Keeps the details of the last workflow created in this environment. */
export function saveWorkflow(details) {
  const record = readJson(recordFile(), {})
  writeJson(recordFile(), { ...record, lastCreated: { ...details, savedAt: new Date().toISOString() } })
}
