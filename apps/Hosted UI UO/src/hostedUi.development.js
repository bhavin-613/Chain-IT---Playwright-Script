import * as DevSdk from "@chainit-inc/hosted-ui";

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

export const OrgOnboarding = DevSdk.OrgOnboarding || null;
export const orgOnboardingSupported = Boolean(DevSdk.OrgOnboarding);
export const authSupported = true;
export const addonsSupported = true;
