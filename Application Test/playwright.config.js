import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseConfig } from '../common/config.js'

const projectDir = path.dirname(fileURLToPath(import.meta.url))

export default baseConfig({ projectDir, baseURL: 'https://develop-sdk.chainit.online' })
