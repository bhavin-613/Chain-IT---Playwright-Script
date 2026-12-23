import { resolveTarget } from './environments.js'

const target = resolveTarget(process.env.TARGET || 'dev')

export function currentTarget() {
  return target
}
