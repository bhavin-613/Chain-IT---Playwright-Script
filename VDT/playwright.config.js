import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseConfig } from '../common/config.js'
import { resolveTarget } from './support/environments.js'

const projectDir = path.dirname(fileURLToPath(import.meta.url))
const target = resolveTarget(process.env.TARGET || 'stage')

export default baseConfig({ projectDir, targetName: target.name, baseURL: target.sdkOrigin })
