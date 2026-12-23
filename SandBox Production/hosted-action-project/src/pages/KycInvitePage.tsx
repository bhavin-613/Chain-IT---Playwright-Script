import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HostedInvite, HostedUiProvider } from '@chainitservices/hosted-ui';
import { hostedUiConfig } from '../hostedUi';
import { ActionLayout, ActionNotice } from '../components/ActionLayout';

type Toast = { kind: 'ok' | 'error'; text: string };

export function KycInvitePage() {
  const [params] = useSearchParams();
  const linkCode = params.get('code')?.trim() ?? '';
  const [toast, setToast] = useState<Toast | null>(null);

  // Toasts float above the SDK, so they never change its layout.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 8000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!linkCode) {
    return (
      <ActionLayout>
        <ActionNotice title="Invitation link needed">
          Open this page from the link in your invitation email. The link includes a unique code
          (<code>?code=</code>) that this page needs.
        </ActionNotice>
      </ActionLayout>
    );
  }

  return (
    <ActionLayout>
      <HostedUiProvider config={hostedUiConfig} embedLayout>
        <HostedInvite
          linkCode={linkCode}
          onComplete={({ accepted }) =>
            setToast(
              accepted
                ? { kind: 'ok', text: 'Verification complete. You can close this page.' }
                : { kind: 'error', text: 'The invitation was not accepted.' },
            )
          }
          onError={(err) => setToast({ kind: 'error', text: err.message })}
        />
      </HostedUiProvider>
      {toast && (
        <div className={`action-toast action-toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
          {toast.text}
        </div>
      )}
    </ActionLayout>
  );
}
