import { useEffect, useState } from "react";
import {
  addonsSupported,
  findAddonsHubTask,
  getTask,
  Invite,
  KycAddonParentTask,
  resolveKycHubFromInviteTask,
  TaskDetail,
} from "@chainit-active/hosted-ui";
import { persistKycHubParentId, readStoredKycHubParentId } from "../lib/kycHubSession.js";
import { areAddonChecksFinished, listAddonChecks } from "../lib/addonProgress.js";
import { buildCheckDetail, buildCheckResultRows, buildInviteOutcome } from "../lib/addonResults.js";
import { navigate } from "../lib/routes.js";
import { Spinner, StatusPanel } from "./AppShell.jsx";
import { AddonResultsPanel } from "./AddonResultsPanel.jsx";

export const INVITE_STEPS = ["Review invitation", "Complete add-on checks", "All done", "Results"];

// Shows the invitation conditions and the pass/fail verdict. Used when there are no add-on checks to list.
function InviteOutcomeList({ inviteResult }) {
  const outcome = buildInviteOutcome(inviteResult);
  return (
    <>
      <p className="addon-results__summary">{outcome.headline}</p>
      <ul className="addon-results" aria-label="Invitation conditions">
        {outcome.rows.map((row) => (
          <li key={row.label} className={`addon-results__row addon-results__row--${row.result}`}>
            <span className="addon-results__title">{row.label}</span>
            <span className="addon-results__detail">{row.detail}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function InviteAddonFlow({ linkCode, onStepChange, onError }) {
  const storedHubId = addonsSupported ? readStoredKycHubParentId() : null;
  const [inviteResult, setInviteResult] = useState(null);
  const [postInvite, setPostInvite] = useState(() => (storedHubId ? { kind: "hub", kycParentTaskId: storedHubId } : null));
  const [performTaskId, setPerformTaskId] = useState(null);

  useEffect(() => {
    if (!addonsSupported || !inviteResult?.accepted || !inviteResult.taskId) return undefined;
    let cancelled = false;
    setPostInvite({ kind: "resolving" });
    resolveKycHubFromInviteTask(inviteResult.taskId)
      .then((hub) => {
        if (cancelled) return;
        if (hub) {
          persistKycHubParentId(hub.kycParentTaskId);
          setPostInvite({ kind: "hub", kycParentTaskId: hub.kycParentTaskId });
        } else {
          setPostInvite({ kind: "done-only" });
        }
      })
      .catch((error) => {
        if (!cancelled) setPostInvite({ kind: "error", message: error instanceof Error ? error.message : "Could not load the add-on checks." });
      });
    return () => { cancelled = true; };
  }, [inviteResult]);

  // While the add-on hub is on screen (after closing a check, or on reload with a stored hub),
  // move to "All done" once every check on it is finished. Any failure keeps the hub as it was.
  const hubParentId = postInvite?.kind === "hub" ? postInvite.kycParentTaskId : null;
  useEffect(() => {
    if (!addonsSupported || !hubParentId || performTaskId) return undefined;
    let cancelled = false;
    getTask(hubParentId)
      .then(({ task }) => {
        const hub = findAddonsHubTask(task);
        if (!cancelled && areAddonChecksFinished(hub)) {
          const checks = listAddonChecks(hub);
          setPostInvite({ kind: "complete", checks: buildCheckResultRows(checks), details: checks.map(buildCheckDetail) });
        }
      })
      .catch(() => {
        // Keep the hub visible; the user can still open checks from it.
      });
    return () => { cancelled = true; };
  }, [hubParentId, performTaskId]);

  const showingInvite = !inviteResult && postInvite?.kind !== "hub" && postInvite?.kind !== "complete" && postInvite?.kind !== "results";
  const step = showingInvite ? 0
    : postInvite?.kind === "hub" || postInvite?.kind === "resolving" ? 1
    : postInvite?.kind === "results" ? 3
    : 2;
  useEffect(() => { onStepChange?.(step); }, [step, onStepChange]);

  if (showingInvite) {
    return (
      <div className="sdk-host">
        <Invite
          linkCode={linkCode}
          autoStartTask={addonsSupported ? false : undefined}
          onComplete={setInviteResult}
          onError={(error) => onError?.(error?.message || "The invitation could not be loaded.")}
        />
      </div>
    );
  }

  if (performTaskId) {
    const backToHub = () => setPerformTaskId(null);
    return (
      <div className="sdk-host">
        <TaskDetail taskId={performTaskId} onBack={backToHub} onComplete={backToHub} onExit={backToHub} />
      </div>
    );
  }

  if (postInvite?.kind === "hub") {
    return (
      <>
        <div className="hint-banner">
          <span aria-hidden="true">💡</span>
          Pick any check below to complete it. You can leave and continue later from <button type="button" className="inline-link" onClick={() => navigate("/tasks")}>My tasks</button>.
        </div>
        <div className="sdk-host">
          <KycAddonParentTask parentTaskId={postInvite.kycParentTaskId} onLeafTaskClick={setPerformTaskId} />
        </div>
      </>
    );
  }

  if (postInvite?.kind === "resolving") {
    return <Spinner label="Preparing your add-on checks…" />;
  }

  if (postInvite?.kind === "error") {
    return (
      <StatusPanel tone="error" icon="!" title="We couldn't load your add-on checks" actions={<button type="button" className="btn btn--primary" onClick={() => navigate("/tasks")}>Open My tasks</button>}>
        <p>{postInvite.message}</p>
      </StatusPanel>
    );
  }

  if (postInvite?.kind === "results") {
    const backToAllDone = () => setPostInvite({ ...postInvite, kind: "complete" });
    return <AddonResultsPanel details={postInvite.details} onBack={backToAllDone} />;
  }

  if (!inviteResult?.accepted && postInvite?.kind !== "complete") {
    return (
      <StatusPanel tone="neutral" icon="✕" title="Invitation declined">
        <p>Your response was recorded. You can close this window.</p>
        {inviteResult && <InviteOutcomeList inviteResult={inviteResult} />}
      </StatusPanel>
    );
  }

  return (
    <StatusPanel
      tone="success"
      icon="✓"
      title="Invitation accepted"
      actions={postInvite?.details?.length > 0 ? (
        <button type="button" className="btn btn--primary" onClick={() => setPostInvite({ ...postInvite, kind: "results" })}>View results</button>
      ) : undefined}
    >
      <p>{postInvite?.kind === "done-only" ? "There are no add-on checks for this invitation. You're all set." : "Thank you — your verification has been submitted."}</p>
      {!(postInvite?.checks?.length > 0) && <InviteOutcomeList inviteResult={inviteResult} />}
      {postInvite?.checks?.length > 0 && (
        <ul className="addon-results" aria-label="Add-on results">
          {postInvite.checks.map((row, index) => (
            <li key={index} className={`addon-results__row addon-results__row--${row.result}`}>
              <span className="addon-results__title">{row.title}</span>
              <span className="addon-results__detail">{row.detail}</span>
            </li>
          ))}
        </ul>
      )}
      {inviteResult?.taskId && <p className="muted">Reference: <code>{inviteResult.taskId}</code></p>}
    </StatusPanel>
  );
}
