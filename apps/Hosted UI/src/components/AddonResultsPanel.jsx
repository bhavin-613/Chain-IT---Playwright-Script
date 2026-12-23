import { Fragment } from "react";
import { StatusPanel } from "./AppShell.jsx";

// Results step: one card per add-on check, showing the verdict, the rule behind it, and the task record fields.
export function AddonResultsPanel({ details, onBack }) {
  const list = details ?? [];
  const verifiedCount = list.filter((item) => item.result === "passed").length;
  return (
    <StatusPanel
      tone="neutral"
      icon="≡"
      title="Results"
      actions={<button type="button" className="btn btn--primary" onClick={onBack}>Back to All done</button>}
    >
      {list.length === 0 ? (
        <p>No add-on checks were found for this invitation.</p>
      ) : (
        <div className="addon-detail-list">
          <p className="addon-results__summary">
            {verifiedCount} of {list.length} checks verified.
          </p>
          {list.map((item, index) => (
            <section key={index} className={`addon-detail addon-detail--${item.result}`}>
              <header className="addon-detail__head">
                <span className="addon-detail__title">{item.title}</span>
                <span className={`addon-detail__verdict addon-detail__verdict--${item.result}`}>{item.verdict}</span>
              </header>
              {item.summary && <p className="addon-detail__summary">{item.summary}</p>}
              <ul className="addon-detail__conditions">
                {item.conditions.map((line, lineIndex) => (
                  <li key={lineIndex}>{line}</li>
                ))}
              </ul>
              {item.facts.length > 0 && (
                <dl className="addon-detail__facts">
                  {item.facts.map((fact) => (
                    <Fragment key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{String(fact.value)}</dd>
                    </Fragment>
                  ))}
                </dl>
              )}
            </section>
          ))}
        </div>
      )}
      <p className="muted">
        The results above come only from ChainIT's task record. The actual answers from the providers (for example the PEP screen's true or false reply, or the bank and SSN data) are not shown here.
      </p>
    </StatusPanel>
  );
}
