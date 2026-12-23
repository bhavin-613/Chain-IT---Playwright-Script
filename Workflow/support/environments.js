// Develop admin portal. Workflows are created under the Stark Industries organization.
// Menu path: Configuration > Workflow > Created by me > WorkFlow Automation > Create Workflow.

const STARK_ORG_ID = '35b9b16b-bf53-4d81-b9bc-be071d497f4a'

export const targets = {
  dev: {
    name: 'dev',
    orgId: STARK_ORG_ID,
    orgName: 'Stark Industries',
    adminUrl: `https://develop-admin.chainit.online/${STARK_ORG_ID}/organization`,
    scanQrUrl: 'https://develop-admin.chainit.online/scan-qr',
    workflowUrl: `https://develop-admin.chainit.online/${STARK_ORG_ID}/workflow`,
    folderName: 'WorkFlow Automation',
    recordPath: 'runtime/dev/workflow.json',
  },
}

export function resolveTarget(name) {
  const key = (name || 'dev').toLowerCase()
  const target = targets[key]
  if (!target) {
    throw new Error(`Unknown TARGET "${name}". Use dev. Staging is not configured for Workflow yet.`)
  }
  return target
}
