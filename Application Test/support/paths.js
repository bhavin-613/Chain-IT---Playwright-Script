import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Resolves a project-relative path such as `fixtures/Logo/images.png`. */
export function projectPath(relative) {
  return path.join(projectDir, relative)
}
