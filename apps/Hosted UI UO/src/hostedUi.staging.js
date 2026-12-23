// Stage uses the 1.0.11-staging.1 SDK from @chainit-inc/hosted-ui-stage.
// Its API, idscan, and WebSocket hosts are already the stage hosts, so vite.config.js does not rewrite them.
// Since 1.0.11 the stage build exports Invite plus the task and add-on screens, same shape as the develop SDK.
import * as StageSdk from "@chainit-inc/hosted-ui-stage";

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
} from "@chainit-inc/hosted-ui-stage";

export const OrgOnboarding = StageSdk.OrgOnboarding || null;
export const orgOnboardingSupported = Boolean(StageSdk.OrgOnboarding);
export const authSupported = true;
export const addonsSupported = true;
