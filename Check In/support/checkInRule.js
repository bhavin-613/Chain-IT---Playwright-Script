import { writeJson } from '../../common/files.js'
import { currentTarget, projectPath } from './target.js'

export function saveCheckInRules(rules) {
  writeJson(projectPath(currentTarget().checkInPath), {
    rules,
    savedAt: new Date().toISOString(),
  })
}
