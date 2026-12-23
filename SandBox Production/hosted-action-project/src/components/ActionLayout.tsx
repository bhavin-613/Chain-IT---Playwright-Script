import type { ReactNode } from 'react';
import { isSandboxMode } from '../hostedUi';

function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M16 3 5 7.5v7.2c0 6.4 4.5 11.4 11 14.3 6.5-2.9 11-7.9 11-14.3V7.5L16 3Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="m11 16 3.5 3.5L21.5 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" stroke="currentColor" strokeWidth="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// Full-viewport shell: slim header plus a stage that fills every remaining pixel.
// The verification SDK renders inside the stage, so the face scan gets the whole screen.
export function ActionLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`action-layout${isSandboxMode ? ' action-layout--sandbox' : ''}`}>
      <header className="action-header">
        <div className="action-brand">
          <span className="action-brand__logo">
            <LogoMark />
          </span>
          <span>Identity verification</span>
        </div>
        <div className="action-secure" title="Your connection is encrypted">
          <LockIcon />
          <span>Secure session</span>
        </div>
      </header>
      <main className="action-stage">{children}</main>
    </div>
  );
}

export function ActionNotice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="action-notice-wrap">
      <section className="action-notice" role="alert">
        <div className="action-notice__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
            <path d="M12 3 2.5 20h19L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M12 10v4.5M12 17.5v.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
        <h1>{title}</h1>
        <p>{children}</p>
      </section>
    </div>
  );
}
