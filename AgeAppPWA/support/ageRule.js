import { expect } from '@playwright/test'
import { readJson, writeJson } from '../../common/files.js'
import { currentTarget, projectPath } from './target.js'

export function saveAgeRule(rule) {
  writeJson(projectPath(currentTarget().ageRulePath), {
    ...rule,
    savedAt: new Date().toISOString(),
  })
}

export function loadAgeRule() {
  const rule = readJson(projectPath(currentTarget().ageRulePath))
  expect(typeof rule?.name, 'stored Age App rule name').toBe('string')
  expect(rule.name, 'stored Age App rule name').not.toBe('')
  return rule
}
