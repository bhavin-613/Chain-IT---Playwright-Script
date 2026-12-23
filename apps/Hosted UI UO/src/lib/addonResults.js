// Maps ChainIT results into rows for a Results panel.
// Each row: { label, result, detail }, where result is "passed" | "failed" | "review" | "not_available".
// Rules mirror the SDK's own CBC summary (dist/index.js, M0e): SSN is verified only when
// outputClaims.hasValidSsn is truthy; national database records are counted from usFederalCountyOrders.

export const RESULT = { PASSED: "passed", FAILED: "failed", REVIEW: "review", NOT_AVAILABLE: "not_available" };

const NOT_RETURNED = { result: RESULT.NOT_AVAILABLE, detail: "Not returned by ChainIT" };

export function buildCbcResultTerms(certnResponse) {
  const checks = certnResponse?.data?.checks ?? [];
  const ssnCheck = checks.find((check) => check.type === "US_SSN_TRACE_1");
  const criminalCheck = checks.find((check) => check.type === "US_NATIONAL_CRIMINAL_DATABASE_1");

  const ssnRow = !ssnCheck
    ? { label: "SSN trace", ...NOT_RETURNED }
    : ssnCheck.outputClaims?.hasValidSsn
      ? { label: "SSN trace", result: RESULT.PASSED, detail: "SSN matches the details provided" }
      : { label: "SSN trace", result: RESULT.FAILED, detail: "SSN could not be verified" };

  let criminalRow;
  if (!criminalCheck) {
    criminalRow = { label: "National criminal database", ...NOT_RETURNED };
  } else {
    const orders = criminalCheck.outputClaims?.usFederalCountyOrders;
    const count = Array.isArray(orders) ? orders.length : 0;
    criminalRow = count === 0
      ? { label: "National criminal database", result: RESULT.PASSED, detail: "No records returned" }
      : { label: "National criminal database", result: RESULT.REVIEW, detail: `${count} record(s) returned, needs review` };
  }

  return [ssnRow, criminalRow];
}

export function buildTaskStatusTerm(task) {
  const status = (task?.status ?? "PENDING").trim().toUpperCase();
  if (status === "COMPLETED") return { label: "Task status", result: RESULT.PASSED, detail: "Completed" };
  if (status === "REJECTED" || status === "EXPIRED") return { label: "Task status", result: RESULT.FAILED, detail: status.toLowerCase() };
  // IN_REVIEW is shown by the SDK as "submitted and in review". It needs a person to look at it, so it isn't a pass.
  if (status === "IN_REVIEW") return { label: "Task status", result: RESULT.REVIEW, detail: "In review" };
  return { label: "Task status", result: RESULT.NOT_AVAILABLE, detail: "Not finished yet" };
}

// The PEP screen returns a plain boolean. The SDK only treats `true` as success (Moe in dist/index.js).
// `false` is shown as failed (agreed on 24 Nov).
export function buildPepScreeningTerm(rawBody) {
  const text = String(rawBody ?? "").trim().toLowerCase();
  if (text === "true") return { label: "PEP screening", result: RESULT.PASSED, detail: "Screening returned true" };
  if (text === "false") return { label: "PEP screening", result: RESULT.FAILED, detail: "Screening returned false" };
  return { label: "PEP screening", ...NOT_RETURNED };
}

// One row per add-on check on the hub, for the results list on the "All done" screen.
export function buildCheckResultRows(checks) {
  return (checks ?? []).map((check) => {
    const term = buildTaskStatusTerm(check);
    return { title: check?.title || "Add-on check", result: term.result, detail: term.detail };
  });
}

// A 400 from the CBC submit means the request was refused, so the submission did not happen.
export function buildSubmissionErrorTerm(label, status, message) {
  if (status === 400) return { label, result: RESULT.FAILED, detail: message || "Request refused (400)" };
  return { label, result: RESULT.NOT_AVAILABLE, detail: "No error returned" };
}

// Outcome of the invitation step itself. The SDK's onComplete gives { taskId, accepted }.
// The SDK sets accepted = status !== "rejected", so a declined invitation arrives as accepted: false.
export function buildInviteOutcome(inviteResult) {
  const responded = Boolean(inviteResult);
  const accepted = inviteResult?.accepted === true;
  const taskId = inviteResult?.taskId;
  const rows = [
    {
      label: "Invitation response sent",
      result: responded ? RESULT.PASSED : RESULT.NOT_AVAILABLE,
      detail: responded ? "ChainIT received your answer" : "No answer was recorded",
    },
    {
      label: "Invitation accepted",
      result: accepted ? RESULT.PASSED : RESULT.FAILED,
      detail: accepted ? "You accepted the invitation" : "The invitation was declined",
    },
    {
      label: "Task created",
      result: taskId ? RESULT.PASSED : RESULT.NOT_AVAILABLE,
      detail: taskId ? `Task ${taskId}` : "No task reference was returned",
    },
  ];
  const hasFailed = rows.some((row) => row.result === RESULT.FAILED);
  const hasMissing = rows.some((row) => row.result === RESULT.NOT_AVAILABLE);
  const verdict = hasFailed ? RESULT.FAILED : hasMissing ? RESULT.NOT_AVAILABLE : RESULT.PASSED;
  const headline = verdict === RESULT.PASSED
    ? "Test passed: every condition below matched."
    : verdict === RESULT.FAILED
      ? "Test failed: the invitation was not accepted."
      : "Test incomplete: some conditions could not be confirmed.";
  return { verdict, headline, rows };
}

const VERDICT_LABEL = {
  [RESULT.PASSED]: "Passed",
  [RESULT.FAILED]: "Failed",
  [RESULT.REVIEW]: "In review",
  [RESULT.NOT_AVAILABLE]: "Not available",
};

function formatWhen(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function formatDay(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString();
}

// Statement date range from the task metadata, e.g. "24/10/2026 to 24/11/2026".
function formatPeriod(start, end) {
  const from = formatDay(start);
  const to = formatDay(end);
  if (from && to) return `${from} to ${to}`;
  return from || to || null;
}

// Full detail for one add-on check on the Results step: the verdict, the rule behind it, and the task record fields.
export function buildCheckDetail(check) {
  const status = (check?.status ?? "PENDING").trim().toUpperCase();
  const term = buildTaskStatusTerm(check);
  const completedAt = formatWhen(check?.completionDate);
  const conditions = [];

  if (status === "COMPLETED") {
    conditions.push(completedAt ? `ChainIT marked this check as done at ${completedAt}.` : "ChainIT marked this check as done.");
  } else if (status === "REJECTED") {
    conditions.push(`ChainIT did not accept this check${check?.rejectionReason ? `: ${check.rejectionReason}` : "."}`);
  } else if (status === "EXPIRED") {
    conditions.push("This check ran out of time before it was finished.");
  } else if (status === "IN_REVIEW") {
    conditions.push("This check was sent to a person to review. There is no final answer yet.");
  } else {
    conditions.push("This check is not finished yet.");
  }

  const title = check?.title || "Add-on check";
  const period = formatPeriod(check?.metadata?.statementStartDate, check?.metadata?.statementEndDate);

  // One plain sentence for the top of the card, so the user sees what was verified and the outcome.
  let summary;
  if (status === "COMPLETED") {
    summary = `${title} is verified.${period ? ` Statements covering ${period} were submitted.` : ""}${completedAt ? ` ChainIT recorded it as complete on ${completedAt}.` : ""}`;
  } else if (status === "REJECTED") {
    summary = `${title} was not verified.`;
  } else if (status === "EXPIRED") {
    summary = `${title} was not finished in time, so it was not verified.`;
  } else if (status === "IN_REVIEW") {
    summary = `${title} is waiting for a person to review it. It is not verified yet.`;
  } else {
    summary = `${title} is not finished yet.`;
  }

  const facts = [
    { label: "Statement period", value: period },
    { label: "Task ID", value: check?.id },
    { label: "ChainIT status", value: status },
    { label: "Created", value: formatWhen(check?.createdAt) },
    { label: "Last updated", value: formatWhen(check?.updatedAt) },
    { label: "Completed at", value: completedAt },
    { label: "Rejection reason", value: check?.rejectionReason },
    { label: "Note", value: check?.contextNote },
  ].filter((fact) => fact.value);

  return {
    title,
    result: term.result,
    verdict: VERDICT_LABEL[term.result],
    summary,
    conditions,
    facts,
  };
}
