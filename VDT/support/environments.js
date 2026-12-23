const DEV_ORG_ID = '92212070-fe3d-434e-9076-94fe2280fc26'

export const targets = {
  stage: {
    name: 'stage',
    sdkOrigin: 'https://staging-sdk.chainit.online',
    adminUrl: 'https://staging-admin.chainit.online/',
    apiOrigin: 'https://staging-api.chainit.online',
    callbackUrl: `https://develop-sdk.chainit.online/developer/${DEV_ORG_ID}/dashboard`,
    transferToOrgId: '30f9bf5b-3a2b-4430-8672-a84b4c92d144',
    credentialsPath: 'runtime/application-credentials.json',
    registryPath: 'runtime/stage/registry.json',
    reportPath: 'reports/STAGE-vdt-api-report.md',
    resultPath: 'runtime/stage/vdt-test.json',
  },
  dev: {
    name: 'dev',
    sdkOrigin: 'https://develop-sdk.chainit.online',
    orgId: DEV_ORG_ID,
    orgName: 'OceanCare Research Institute',
    adminUrl: `https://develop-admin.chainit.online/${DEV_ORG_ID}/organization`,
    apiOrigin: 'https://develop-api.chainit.online',
    callbackUrl: `https://develop-sdk.chainit.online/developer/${DEV_ORG_ID}/dashboard`,
    transferToOrgId: '35b9b16b-bf53-4d81-b9bc-be071d497f4a',
    credentialsPath: 'runtime/dev/application-credentials.json',
    registryPath: 'runtime/dev/registry.json',
    reportPath: 'reports/DEV-vdt-api-report.md',
    resultPath: 'runtime/dev/vdt-test.json',
  },
}

export function resolveTarget(name) {
  const key = (name || 'stage').toLowerCase()
  const target = targets[key]
  if (!target) {
    throw new Error(`Unknown TARGET "${name}". Use stage or dev.`)
  }
  return target
}
