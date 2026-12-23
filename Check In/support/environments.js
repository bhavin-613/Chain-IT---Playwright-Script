const DEV_ORG_ID = '92212070-fe3d-434e-9076-94fe2280fc26'

export const targets = {
  dev: {
    name: 'dev',
    orgId: DEV_ORG_ID,
    orgName: 'OceanCare Research Institute',
    adminUrl: `https://develop-admin.chainit.online/${DEV_ORG_ID}/organization`,
    scanQrUrl: 'https://develop-admin.chainit.online/scan-qr',
    checkInPath: 'runtime/dev/check-in-rules.json',
  },
}

export function resolveTarget(name) {
  const key = (name || 'dev').toLowerCase()
  const target = targets[key]
  if (!target) {
    throw new Error(`Unknown TARGET "${name}". Use dev.`)
  }
  return target
}
