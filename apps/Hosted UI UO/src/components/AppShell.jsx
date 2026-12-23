import { navigate } from "../lib/routes.js";

function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="brand-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b7cff" />
          <stop offset="1" stopColor="#22c3a6" />
        </linearGradient>
      </defs>
      <path d="M16 2 4 7v8c0 7.4 5.1 13.3 12 15 6.9-1.7 12-7.6 12-15V7L16 2Z" fill="url(#brand-gradient)" />
      <path d="m11 16 3.5 3.5L21.5 12" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEP_HINTS = [
  "Sign in and accept the invitation from your requester.",
  "Finish each requested check, like bank or ID verification.",
  "Your results are shared securely with the requester.",
  "See how each add-on check was decided.",
];

function Stepper({ steps, current }) {
  return (
    <ol className="stepper" aria-label="Progress">
      {steps.map((label, index) => {
        const state = index < current ? "done" : index === current ? "active" : "todo";
        return (
          <li key={label} className={`stepper__item stepper__item--${state}`} aria-current={state === "active" ? "step" : undefined}>
            <span className="stepper__dot">{state === "done" ? "✓" : index + 1}</span>
            <span className="stepper__text">
              <span className="stepper__label">{label}</span>
              <span className="stepper__hint">{STEP_HINTS[index]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const TRUST_POINTS = [
  { icon: "🔒", text: "Encrypted end to end" },
  { icon: "🛡️", text: "Your data is never sold" },
  { icon: "⚡", text: "Takes just a few minutes" },
];

export function AppShell({ envLabel, title, subtitle, steps, currentStep, showTasksLink, showOrgOnboardingLink, activeNav, children, notices }) {
  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => navigate("/")}>
          <BrandMark />
          <span className="brand__name">ChainIT <strong>Verify</strong></span>
        </button>
        <nav className="topbar__nav">
          <button type="button" className={`nav-link ${activeNav === "home" ? "nav-link--active" : ""}`} onClick={() => navigate("/")}>Home</button>
          {showOrgOnboardingLink && (
            <button type="button" className={`nav-link ${activeNav === "org-onboarding" ? "nav-link--active" : ""}`} onClick={() => navigate("/org-onboarding")}>Org onboarding</button>
          )}
          {showTasksLink && (
            <button type="button" className={`nav-link ${activeNav === "tasks" ? "nav-link--active" : ""}`} onClick={() => navigate("/tasks")}>My tasks</button>
          )}
          {envLabel && <span className="env-pill">{envLabel}</span>}
        </nav>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar__intro">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {steps && <Stepper steps={steps} current={currentStep} />}
          {notices}
          <ul className="trust">
            {TRUST_POINTS.map((point) => (
              <li key={point.text}><span aria-hidden="true">{point.icon}</span>{point.text}</li>
            ))}
            <li className="trust__powered">Powered by ChainIT</li>
          </ul>
        </aside>

        <main className="stage">
          <section className="stage__window">
            {children}
          </section>
        </main>
      </div>
    </div>
  );
}

export function StatusPanel({ tone = "info", icon, title, children, actions }) {
  return (
    <div className={`status-panel status-panel--${tone}`} role={tone === "error" ? "alert" : undefined}>
      <div className="status-panel__icon" aria-hidden="true">{icon}</div>
      <h2>{title}</h2>
      {children && <div className="status-panel__body">{children}</div>}
      {actions && <div className="status-panel__actions">{actions}</div>}
    </div>
  );
}

export function Spinner({ label }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
