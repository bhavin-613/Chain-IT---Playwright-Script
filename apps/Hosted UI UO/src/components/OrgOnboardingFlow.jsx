import { useState } from "react";
import { OrgOnboarding, orgOnboardingSupported } from "@chainit-active/hosted-ui";
import { navigate } from "../lib/routes.js";
import { StatusPanel } from "./AppShell.jsx";

export function OrgOnboardingFlow({ orgId, inviteId, onError }) {
  const [completedOrgId, setCompletedOrgId] = useState("");
  const [phaseState, setPhaseState] = useState(null);

  if (!orgOnboardingSupported || !OrgOnboarding) {
    return (
      <StatusPanel tone="info" icon="!" title="Organization Onboarding unavailable">
        <p>The active Hosted UI SDK build for this environment does not export <code>OrgOnboarding</code>.</p>
      </StatusPanel>
    );
  }

  if (completedOrgId) {
    return (
      <StatusPanel
        tone="success"
        icon="✓"
        title="Organization onboarding complete"
        actions={(
          <>
            <button type="button" className="btn btn--primary" onClick={() => navigate("/tasks")}>Go to My tasks</button>
            <button type="button" className="btn" onClick={() => navigate("/")}>Back to Home</button>
          </>
        )}
      >
        <p>Your organization onboarding is complete. Organization ID: <code>{completedOrgId}</code>.</p>
      </StatusPanel>
    );
  }

  return (
    <div className="sdk-host" data-testid="org-onboarding-host" data-org-phase={phaseState?.phase || ""}>
      <OrgOnboarding
        orgId={orgId}
        inviteId={inviteId}
        onStateChange={(state) => {
          setPhaseState(state || null);
        }}
        onComplete={({ orgId: finishedOrgId }) => {
          const url = new URL(window.location.href);
          url.searchParams.delete("orgId");
          url.searchParams.delete("inviteId");
          window.history.replaceState({}, "", url.pathname + url.search);
          setCompletedOrgId(finishedOrgId || "completed");
        }}
        onError={(error) => {
          const message = error instanceof Error ? error.message : "Organization onboarding encountered an error.";
          onError?.(message);
        }}
      />
    </div>
  );
}
