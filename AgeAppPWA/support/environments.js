const DEV_ORG_ID = '92212070-fe3d-434e-9076-94fe2280fc26'

const STAGE_ORG_ID = '1fdf10b9-47c0-4d87-9e6d-d5a63a5234e5'

export const targets = {
  dev: {
    name: 'dev',
    orgId: DEV_ORG_ID,
    orgName: 'OceanCare Research Institute',
    adminUrl: `https://develop-admin.chainit.online/${DEV_ORG_ID}/organization`,
    scanQrUrl: 'https://develop-admin.chainit.online/scan-qr',
    pwaUrl: 'https://develop-pwa.ageapp.com',
    ageRulePath: 'runtime/dev/age-app-pwa-rule.json',
    // Person who scans. mismatchSex is used by the fail rule.
    person: { firstName: 'Marisa', lastName: 'Bernheiser', sex: 'Female', mismatchSex: 'Male' },
  },
  stage: {
    name: 'stage',
    orgId: STAGE_ORG_ID,
    orgName: 'Apple',
    adminUrl: `https://staging-admin.chainit.online/${STAGE_ORG_ID}/organization`,
    scanQrUrl: 'https://staging-admin.chainit.online/scan-qr',
    pwaUrl: 'https://staging-pwa.ageapp.com/auth',
    ageRulePath: 'runtime/stage/age-app-pwa-rule.json',
    person: { firstName: 'Richard', lastName: 'Reyes', sex: 'Male', mismatchSex: 'Female' },
  },
}

export function resolveTarget(name) {
  const key = (name || 'dev').toLowerCase()
  const target = targets[key]
  if (!target) {
    throw new Error(`Unknown TARGET "${name}". Use dev or stage.`)
  }
  return target
}
