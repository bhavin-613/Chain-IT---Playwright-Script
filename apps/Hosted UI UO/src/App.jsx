import { useCallback, useEffect, useMemo, useState } from "react";
import { addonsSupported, authSupported, HostedUiProvider, InitiateAuthFlow, orgOnboardingSupported } from "@chainit-active/hosted-ui";
import { AppShell, Spinner, StatusPanel } from "./components/AppShell.jsx";
import { INVITE_STEPS, InviteAddonFlow } from "./components/InviteAddonFlow.jsx";
import { OrgOnboardingFlow } from "./components/OrgOnboardingFlow.jsx";
import { SignedInHome } from "./components/SignedInHome.jsx";
import { TasksExplorer } from "./components/TasksExplorer.jsx";
import { describeInvalidLinkCode, useAppRoute } from "./lib/routes.js";
import { getSession, loadClientId } from "./lib/session.js";

const ENV_LABELS = { development: "Development", sandbox: "Sandbox", staging: "Stage", production: "Production" };
const ENV_LABEL = ENV_LABELS[import.meta.env.MODE] || import.meta.env.MODE;
// Sandbox must set the SDK mode, or the SDK uses the develop idscan and WebSocket hosts for sessions.
const SDK_MODE = import.meta.env.MODE === "sandbox" ? "sandbox" : undefined;

export default function App() {
  const [clientId, setClientId] = useState("");
  const [configLoading, setConfigLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");
  const [inviteStep, setInviteStep] = useState(0);
  const { linkCode, onTasksRoute, onOrgOnboardingRoute, orgId, inviteId } = useAppRoute();
  const showTasks = addonsSupported && onTasksRoute;
  const showOrgOnboarding = orgOnboardingSupported && onOrgOnboardingRoute;
  const invalidLinkMessage = linkCode ? describeInvalidLinkCode(linkCode) : null;

  useEffect(() => {
    let active = true;
    loadClientId()
      .then((id) => { if (active) setClientId(id); })
      .catch((configError) => { if (active) setError(configError.message); })
      .finally(() => { if (active) setConfigLoading(false); });
    return () => { active = false; };
  }, []);

  const configuration = useMemo(
    () => ({
      clientId,
      ...(SDK_MODE ? { mode: SDK_MODE } : {}),
      session: { getSession },
      plaid: { linkMode: "inlineLink", resumeBaseUrl: window.location.origin },
      // Develop/Stage app-config omits hostedUiType even though this
      // application is registered as Hosted Action in the developer portal.
      action: { assumeHostedActionApp: true },
      callbacks: {
        onSuccess: () => { setSignedIn(true); setError(""); },
        onError: (sdkError) => setError(sdkError instanceof Error ? sdkError.message : "The Hosted UI reported an error."),
      },
    }),
    [clientId],
  );

  const onInviteError = useCallback((message) => setError(message), []);

  const shellProps = {
    envLabel: ENV_LABEL,
    showTasksLink: addonsSupported,
    showOrgOnboardingLink: orgOnboardingSupported,
    activeNav: showTasks ? "tasks" : showOrgOnboarding ? "org-onboarding" : linkCode ? undefined : "home",
    notices: error && <p className="notice notice--error" role="alert">{error}</p>,
  };

  if (configLoading) {
    return <AppShell {...shellProps} title="Getting things ready" notices={null}><Spinner label="Connecting to ChainIT…" /></AppShell>;
  }

  if (!clientId) {
    return (
      <AppShell {...shellProps} title="Configuration needed" notices={null}>
        <StatusPanel tone="error" icon="!" title="Hosted UI is not configured">
          <p>{error || "The Hosted UI client ID is not available."}</p>
        </StatusPanel>
      </AppShell>
    );
  }

  let title;
  let subtitle;
  let content;
  let steps;
  if (invalidLinkMessage) {
    title = "This link can't be used";
    content = <StatusPanel tone="error" icon="!" title="Invalid invitation link"><p>{invalidLinkMessage}</p></StatusPanel>;
  } else if (showOrgOnboarding) {
    title = "Organization onboarding";
    subtitle = "Complete your business intake, payment, verification, and identity steps.";
    content = <OrgOnboardingFlow orgId={orgId} inviteId={inviteId} onError={onInviteError} />;
  } else if (showTasks) {
    title = "My tasks";
    subtitle = "Finish any open verification checks. Completed items move to the Complete tab.";
    content = <TasksExplorer />;
  } else if (linkCode) {
    title = inviteStep === 0 ? "You're invited to verify" : inviteStep === 1 ? "Complete your add-on checks" : inviteStep === 3 ? "Your results" : "Verification complete";
    subtitle = inviteStep === 0
      ? "Sign in securely, then review and accept the invitation."
      : inviteStep === 1 ? "A few extra checks were requested. Complete each one to finish."
      : inviteStep === 3 ? "How each add-on check was decided, with its task record." : undefined;
    steps = addonsSupported ? INVITE_STEPS : undefined;
    content = <InviteAddonFlow linkCode={linkCode} onStepChange={setInviteStep} onError={onInviteError} />;
  } else if (authSupported && signedIn) {
    title = "Welcome back";
    subtitle = "You're signed in with ChainIT.";
    content = <SignedInHome onSignedOut={() => setSignedIn(false)} />;
  } else if (!authSupported) {
    title = "Invitation required";
    subtitle = "Open the invitation link from your email to continue.";
    content = (
      <StatusPanel tone="info" icon="✉" title="Invitation link required">
        <p>This Hosted UI only supports invitation links. Open the link from your invitation email (<code>?code=…</code> or <code>/invite/…</code>) to start verification.</p>
      </StatusPanel>
    );
  } else {
    title = "Sign in";
    subtitle = "Use ChainIT's secure hosted sign-in to continue.";
    content = <div className="sdk-host"><InitiateAuthFlow initialScreen="signin" /></div>;
  }

  return (
    <HostedUiProvider config={configuration} embedLayout={showOrgOnboarding}>
      <AppShell {...shellProps} title={title} subtitle={subtitle} steps={steps} currentStep={inviteStep}>
        {content}
      </AppShell>
    </HostedUiProvider>
  );
}
