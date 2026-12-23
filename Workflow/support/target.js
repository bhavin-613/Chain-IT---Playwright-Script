import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveTarget } from './environments.js'

export const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const target = resolveTarget(process.env.TARGET || 'dev')

export function currentTarget() {
  return target
}

/** Resolves a path inside the Workflow project, such as `.auth` or `runtime/dev`. */
export function projectPath(relative) {
  return path.join(projectDir, relative)
}
