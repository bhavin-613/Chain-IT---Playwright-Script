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

export const authSupported = true;
export const addonsSupported = true;
