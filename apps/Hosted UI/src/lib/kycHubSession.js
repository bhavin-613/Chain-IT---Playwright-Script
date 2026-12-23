// The invite code is single-use, so the add-on hub id is kept for the tab
// session to let a refresh or the "My tasks" page return to the same hub.
const KYC_HUB_PARENT_KEY = "chainit-hosted-ui-kyc-hub-parent-id";

export function readStoredKycHubParentId() {
  try {
    return sessionStorage.getItem(KYC_HUB_PARENT_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

export function persistKycHubParentId(parentTaskId) {
  const id = parentTaskId?.trim();
  if (!id) return;
  try {
    sessionStorage.setItem(KYC_HUB_PARENT_KEY, id);
  } catch {
    /* storage unavailable */
  }
}

export function clearStoredKycHubParentId() {
  try {
    sessionStorage.removeItem(KYC_HUB_PARENT_KEY);
  } catch {
    /* storage unavailable */
  }
}
