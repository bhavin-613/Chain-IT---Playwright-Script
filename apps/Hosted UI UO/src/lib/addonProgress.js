// Decides whether every add-on check on the add-ons hub is finished.
// Mirrors the SDK's own rules (@chainit-inc/hosted-ui-dev):
// - the hub task has actionId "ADD_ONS_VERIFICATION"
// - checks are the hub's sub-tasks that have an actionId (and are not the hub itself)
// - statuses are compared in upper case; a missing status counts as PENDING
// - COMPLETED, REJECTED and EXPIRED are finished; anything else is still open

const ADD_ONS_HUB_ACTION_ID = "ADD_ONS_VERIFICATION";
// IN_REVIEW counts as finished for the hub (agreed on 24 Nov). Results still show it as "in review" (addonResults.js).
const FINISHED_STATUSES = new Set(["COMPLETED", "REJECTED", "EXPIRED", "IN_REVIEW"]);

export function listAddonChecks(hubTask) {
  return (hubTask?.subTasks ?? []).filter(
    (check) => Boolean(check?.actionId?.trim()) && check.actionId !== ADD_ONS_HUB_ACTION_ID,
  );
}

export function areAddonChecksFinished(hubTask) {
  const checks = listAddonChecks(hubTask);
  if (checks.length === 0) return false;
  return checks.every((check) => FINISHED_STATUSES.has((check.status?.trim() || "PENDING").toUpperCase()));
}
