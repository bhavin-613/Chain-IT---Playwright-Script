import { useEffect, useState } from "react";

const LINK_CODE_MAX_LENGTH = 64;

function readLinkCodeFromPath(pathname) {
  if (!pathname.startsWith("/invite/")) return null;
  const segment = pathname.slice("/invite/".length).split("/")[0];
  try {
    return decodeURIComponent(segment).trim() || null;
  } catch {
    return null;
  }
}

/** Invite short code from `?code=` (action URL, e.g. `/a?code=…`) or `/invite/<code>`. */
export function readLinkCode(location = window.location) {
  return new URLSearchParams(location.search).get("code")?.trim() || readLinkCodeFromPath(location.pathname);
}

export function isTasksRoute(location = window.location) {
  return location.pathname === "/tasks"
    || location.pathname.startsWith("/tasks/")
    || new URLSearchParams(location.search).get("view") === "tasks";
}

export function isOrgOnboardingRoute(location = window.location) {
  const params = new URLSearchParams(location.search);
  return location.pathname === "/org-onboarding"
    || location.pathname.startsWith("/org-onboarding/")
    || params.get("view") === "org-onboarding"
    || Boolean(params.get("orgId")?.trim())
    || Boolean(params.get("inviteId")?.trim());
}

export function readOrgId(location = window.location) {
  return new URLSearchParams(location.search).get("orgId")?.trim() || undefined;
}

export function readInviteId(location = window.location) {
  return new URLSearchParams(location.search).get("inviteId")?.trim() || undefined;
}

/** The resolver expects a short code; a pasted invite JWT will never resolve. */
export function describeInvalidLinkCode(code) {
  const looksLikeJwt = /^eyJ[A-Za-z0-9_-]+\./.test(code);
  if (code.length <= LINK_CODE_MAX_LENGTH && !looksLikeJwt) return null;
  return "This link contains a long token instead of the short invite code. Open the button link from the invitation email, or send a fresh invite from the M2M app.";
}

export function navigate(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function useAppRoute() {
  const [location, setLocation] = useState(() => ({ ...window.location }));

  useEffect(() => {
    const sync = () => setLocation({ ...window.location });
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  return {
    linkCode: readLinkCode(location),
    onTasksRoute: isTasksRoute(location),
    onOrgOnboardingRoute: isOrgOnboardingRoute(location),
    orgId: readOrgId(location),
    inviteId: readInviteId(location),
  };
}
