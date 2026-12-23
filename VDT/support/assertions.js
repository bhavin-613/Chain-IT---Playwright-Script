import { expect } from '@playwright/test'

/** Chai `to.be.a('string').and.not.be.empty`. */
export function expectNonEmptyString(value, message) {
  expect(value, message).toEqual(expect.any(String))
  expect(value, message).not.toHaveLength(0)
}

/** Chai `to.be.an('array').and.not.be.empty`. */
export function expectNonEmptyArray(value, message) {
  expect(Array.isArray(value), message).toBe(true)
  expect(value.length, message).toBeGreaterThan(0)
}
