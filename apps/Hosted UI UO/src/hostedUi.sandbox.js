// Sandbox uses the 1.0.8-dev SDK build from @chainit-inc/hosted-ui.
// vite.config.js retargets that build's develop hosts to the sandbox API host
// when Vite runs in sandbox mode, so these calls go to develop-sandbox-api.
// Sandbox has no add-ons yet, so add-on screens stay off.
import * as SandboxSdk from "@chainit-inc/hosted-ui";

export {
  ADD_ONS_VERIFICATION_ACTION_ID,
  AuthFlow,
  findAddonsHubTask,
  getStoredAccessTokenSnapshot,
  getTask,
  HostedUiProvider,
  InitiateAuthFlow,
  Invite,
  isKycAddonPerformActionId,
  KycAddonParentTask,
  resolveKycHubFromInviteTask,
  subscribeStoredAccessToken,
  TaskDetail,
  TaskList,
  useLogout,
  useUserInfo,
} from "@chainit-inc/hosted-ui";

export const OrgOnboarding = SandboxSdk.OrgOnboarding || null;
export const orgOnboardingSupported = Boolean(SandboxSdk.OrgOnboarding);
export const authSupported = true;
export const addonsSupported = false;
