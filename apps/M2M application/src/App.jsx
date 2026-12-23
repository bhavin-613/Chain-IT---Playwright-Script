import { useState } from "react";

const addonTypes = [
  ["BANK_STATEMENTS", "Bank statements"],
  ["BANK_ACCOUNT_VERIFICATION", "Bank account verification"],
  ["TAX_TRANSCRIPT", "Tax transcript"],
  ["SSN_VERIFICATION", "SSN verification"],
  ["PEP_CHECK", "PEP check"],
  ["CRIMINAL_BACKGROUND_CHECK", "Criminal background check"],
];

const addonLabels = Object.fromEntries(addonTypes);

const durationLabels = {
  lastMonth: "Last month",
  pastTwoMonths: "Past two months",
  pastSixMonths: "Past six months",
  lastFiveYears: "Last five years",
  lastSevenYears: "Last seven years",
  lastTenYears: "Last ten years",
  allTime: "All time",
  custom: "Custom number of months",
};

const addonRules = {
  BANK_STATEMENTS: { durations: ["lastMonth", "pastTwoMonths", "pastSixMonths"], reason: false },
  CRIMINAL_BACKGROUND_CHECK: { durations: ["allTime", "lastFiveYears", "lastSevenYears", "lastTenYears", "custom"], reason: true },
  BANK_ACCOUNT_VERIFICATION: { durations: null, reason: false },
  TAX_TRANSCRIPT: { durations: null, reason: false },
  SSN_VERIFICATION: { durations: null, reason: false },
  PEP_CHECK: { durations: null, reason: false },
};

// Shown in the top bar so it is always clear which environment this build talks to.
const environmentLabels = { development: "Development", staging: "Stage", sandbox: "Sandbox", production: "Production" };
const environmentLabel = environmentLabels[import.meta.env.MODE] || import.meta.env.MODE;

const emptyAddon = { duration: "", customDuration: "", reasonForRequest: "" };

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  message: "",
  payer: "",
  startDate: "",
  // Selected addons keyed by addon type, in the order they were ticked.
  addons: {},
};

async function readResponse(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "The request could not be completed.");
  return body;
}

function invitationBody(form) {
  const body = {
    firstName: form.firstName,
    lastName: form.lastName,
    email: form.email,
    phone: form.phone,
    message: form.message,
    payer: form.payer,
    startDate: form.startDate,
  };
  const addons = Object.entries(form.addons).map(([addonType, values]) => ({
    addonType,
    metadata: {
      duration: values.duration,
      customDuration: values.customDuration,
      reasonForRequest: values.reasonForRequest,
    },
  }));
  if (addons.length) body.addons = addons;
  return body;
}

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState("details");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  // Ticking an addon adds a blank entry. Unticking removes it, so nothing stale is sent or restored later.
  function toggleAddon(addonType, checked) {
    setForm((current) => {
      const addons = { ...current.addons };
      if (checked) addons[addonType] = { ...emptyAddon };
      else delete addons[addonType];
      return { ...current, addons };
    });
  }

  function updateAddon(addonType, event) {
    const { name, value } = event.target;
    setForm((current) => {
      const next = { ...current.addons[addonType], [name]: value };
      if (name === "duration" && value !== "custom") next.customDuration = "";
      return { ...current, addons: { ...current.addons, [addonType]: next } };
    });
  }

  const selectedAddons = Object.entries(form.addons).map(([addonType, values]) => ({
    addonType,
    values,
    label: addonLabels[addonType],
    rule: addonRules[addonType],
  }));

  function reviewDetails(event) {
    event.preventDefault();
    setMessage("");
    const missingDuration = selectedAddons.filter(({ rule, values }) => rule?.durations && !values.duration);
    if (missingDuration.length) {
      setMessage(`Choose a duration for ${missingDuration.map(({ label }) => label).join(", ")}.`);
      return;
    }
    setStep("confirm");
  }

  async function sendInvitation() {
    setSubmitting(true);
    setMessage("");
    try {
      const data = await fetch("/api/kyc/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invitationBody(form)),
      }).then(readResponse);
      setResult(data);
      setStep("complete");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function restart() {
    setForm(initialForm);
    setMessage("");
    setResult(null);
    setStep("details");
  }

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">ChainIT <strong>Client</strong></span>
        <span className="env-pill">{environmentLabel}</span>
      </header>
      <main className="workspace">
      <section className="window">
        <p className="eyebrow">ChainIT integration</p>
        <h1>Send a KYC invitation</h1>
        <p className="lede">Collect customer details, optionally add one or more documented KYC addons, then confirm what ChainIT stored.</p>

        {step === "details" && (
          <form onSubmit={reviewDetails} className="form-grid">
            <label>
              First name
              <input name="firstName" value={form.firstName} onChange={updateForm} required autoComplete="given-name" />
            </label>
            <label>
              Last name
              <input name="lastName" value={form.lastName} onChange={updateForm} required autoComplete="family-name" />
            </label>
            <label>
              Email address
              <input name="email" value={form.email} onChange={updateForm} required type="email" autoComplete="email" />
            </label>
            <label>
              Mobile number
              <input name="phone" value={form.phone} onChange={updateForm} required type="tel" inputMode="numeric" maxLength="10" pattern="[0-9]{10}" autoComplete="tel-national" placeholder="9904512365" />
            </label>
            <label className="wide">
              Message
              <textarea name="message" value={form.message} onChange={updateForm} rows="3" placeholder="Optional note included with the invitation" />
            </label>
            <label>
              Payer
              <select name="payer" value={form.payer} onChange={updateForm}>
                <option value="">Not specified</option>
                <option value="invitee">Invitee</option>
                <option value="inviter">Inviter</option>
                <option value="self">Self</option>
              </select>
            </label>
            <label>
              Start date
              <input name="startDate" value={form.startDate} onChange={updateForm} type="date" />
            </label>

            <fieldset className="addon-picker wide">
              <legend>Addons</legend>
              <p className="hint">Tick every addon to include in this invitation. Leave all unticked to send no addon.</p>
              <div className="addon-options">
                {addonTypes.map(([value, label]) => (
                  <label key={value} className="check">
                    <input type="checkbox" name="addonType" value={value} checked={value in form.addons} onChange={(event) => toggleAddon(value, event.target.checked)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {selectedAddons.map(({ addonType, label, rule, values }) => (
              <fieldset key={addonType} className="addon-card wide">
                <legend>{label}</legend>
                {rule.durations && (
                  <label>
                    Addon duration
                    <select name="duration" value={values.duration} onChange={(event) => updateAddon(addonType, event)}>
                      <option value="">Select duration</option>
                      {rule.durations.map((value) => <option key={value} value={value}>{durationLabels[value]}</option>)}
                    </select>
                  </label>
                )}
                {values.duration === "custom" && (
                  <label>
                    Custom months
                    <input name="customDuration" value={values.customDuration} onChange={(event) => updateAddon(addonType, event)} type="number" min="0" step="1" />
                  </label>
                )}
                {rule.reason && (
                  <label className="wide">
                    Reason for request
                    <input name="reasonForRequest" value={values.reasonForRequest} onChange={(event) => updateAddon(addonType, event)} placeholder="Optional reason sent with the criminal background check" />
                  </label>
                )}
                {addonType === "BANK_STATEMENTS" && <p className="hint wide">Bank statements accepts a duration only. A reason is not sent with this addon.</p>}
                {!rule.durations && <p className="hint wide">This addon is still limited in development. The invite sends the addon type only, plus the message, payer, and start date.</p>}
              </fieldset>
            ))}

            <button type="submit" className="primary wide">Review details</button>
          </form>
        )}

        {step === "confirm" && (
          <section className="confirmation">
            <h2>Confirm customer details</h2>
            <dl>
              <div><dt>Name</dt><dd>{form.firstName} {form.lastName}</dd></div>
              <div><dt>Email</dt><dd>{form.email}</dd></div>
              <div><dt>Mobile</dt><dd>{form.phone}</dd></div>
              {form.message && <div><dt>Message</dt><dd>{form.message}</dd></div>}
              {form.payer && <div><dt>Payer</dt><dd>{form.payer}</dd></div>}
              {form.startDate && <div><dt>Start date</dt><dd>{form.startDate}</dd></div>}
              {selectedAddons.map(({ addonType, label, rule, values }) => (
                <div key={addonType}>
                  <dt>Addon</dt>
                  <dd>
                    <span className="addon-name">{label}</span>
                    {rule.durations && values.duration && (
                      <span className="addon-detail">Duration: {durationLabels[values.duration]}{values.duration === "custom" && values.customDuration ? ` (${values.customDuration})` : ""}</span>
                    )}
                    {rule.reason && values.reasonForRequest && <span className="addon-detail">Reason: {values.reasonForRequest}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="hint">Continuing calls the configured ChainIT invite endpoint. After ChainIT accepts it, the app reads the invite back and compares the stored name, email, and mobile number.</p>
            <div className="actions"><button type="button" className="secondary" onClick={() => setStep("details")}>Back</button><button type="button" className="primary" onClick={sendInvitation} disabled={submitting}>{submitting ? "Sending…" : "Send invitation"}</button></div>
          </section>
        )}

        {step === "complete" && result && (
          <section className="confirmation">
            <h2>Invitation requested</h2>
            <p className="summary">ChainIT accepted the invitation{result.invite.status ? <> and marked it <span className="badge">{result.invite.status}</span></> : ""}. The email goes to <strong>{result.invite.email}</strong>.</p>
            {result.invite.inviteCode && (
              <p className="code-line"><span>Invite code</span><code>{result.invite.inviteCode}</code></p>
            )}
            <h2>Stored by ChainIT</h2>
            <dl>
              {result.fieldCheck.map((check) => (
                <div key={check.field}>
                  <dt>{check.field}</dt>
                  <dd>
                    <span className={check.matches ? "match match--ok" : "match match--bad"}>{check.matches ? "Matches" : "Does not match"}</span>
                    <span className="compare">Sent {check.sent || "blank"} · Stored {check.stored || "blank"}</span>
                  </dd>
                </div>
              ))}
            </dl>
            {result.addonsSent.length > 0 && (
              <p className="hint">
                Addons sent: {result.addonsSent.map((addon) => addonLabels[addon.addonType] || addon.addonType).join(", ")}.
                {" "}Message, payer, start date, and the accepted addon fields were included in the create request. The Hosted UI app id is sent with them. Get Invite Details only returns the name, email, and mobile number.
              </p>
            )}
            {result.omitted?.length > 0 && result.omitted.map((note) => <p key={note} className="notice">{note}</p>)}
            {result.verificationError && <p className="notice" role="alert">{result.verificationError}</p>}
            <button type="button" className="primary" onClick={restart}>Invite another customer</button>
          </section>
        )}

        {message && step !== "complete" && <p className="notice" role="alert">{message}</p>}
      </section>
      </main>
    </div>
  );
}
