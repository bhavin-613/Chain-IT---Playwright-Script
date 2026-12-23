// Production uses the public @chainitservices/hosted-ui 1.0.8 SDK, which targets production hosts natively.
// Production is invite-only: it renders HostedInvite and does not mount InitiateAuthFlow or task/add-on screens.
import * as ProdSdk from "@chainitservices/hosted-ui";
import {
  getStoredAccessTokenSnapshot,
  HostedUiProvider,
  subscribeStoredAccessToken,
  useLogout,
  useUserInfo,
} from "@chainitservices/hosted-ui";

export {
  getStoredAccessTokenSnapshot,
  HostedUiProvider,
  subscribeStoredAccessToken,
  useLogout,
  useUserInfo,
};

export const OrgOnboarding = ProdSdk.OrgOnboarding || null;
export const orgOnboardingSupported = Boolean(ProdSdk.OrgOnboarding);
export const Invite = ProdSdk.Invite || ProdSdk.HostedInvite || null;
export const authSupported = false;
export const addonsSupported = false;
export const ADD_ONS_VERIFICATION_ACTION_ID = "";

export function InitiateAuthFlow() {
  return null;
}

export function AuthFlow() {
  return null;
}

export function TaskList() {
  return null;
}

export function TaskDetail() {
  return null;
}

export function KycAddonParentTask() {
  return null;
}

export function findAddonsHubTask() {
  return null;
}

export function isKycAddonPerformActionId() {
  return false;
}

export async function getTask() {
  throw new Error("Task screens are not available in production.");
}

export async function resolveKycHubFromInviteTask() {
  return null;
}
