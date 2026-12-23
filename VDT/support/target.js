import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveTarget } from './environments.js'

export const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const target = resolveTarget(process.env.TARGET || 'stage')

export function currentTarget() {
  return target
}

/** Resolves a project-relative path such as `runtime/stage/registry.json`. */
export function projectPath(relative) {
  return path.join(projectDir, relative)
}
