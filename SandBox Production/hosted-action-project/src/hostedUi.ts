import { HostedUiMode, type HostedUiConfiguration } from '@chainitservices/hosted-ui';

const clientId = import.meta.env.VITE_CHAINIT_HOSTED_ACTION_CLIENT_ID as string | undefined;

if (!clientId) {
  throw new Error('VITE_CHAINIT_HOSTED_ACTION_CLIENT_ID is not set. Set it at build time.');
}

// "sandbox" targets the sandbox tenant. Anything else, including an unset value, is production.
const modeSetting = (import.meta.env.VITE_CHAINIT_HOSTED_UI_MODE as string | undefined)?.trim().toLowerCase();
const mode = modeSetting === 'sandbox' ? HostedUiMode.Sandbox : HostedUiMode.Production;

// The SDK paints a fixed "Sandbox Mode" banner at the top in sandbox mode. The layout reserves room for it.
export const isSandboxMode = mode === HostedUiMode.Sandbox;

export const hostedUiConfig: HostedUiConfiguration = {
  clientId,
  mode,
  // The sandbox app-config response does not include `hostedUiType`, so the SDK cannot tell
  // this is a Hosted Action app and shows "sign-in only". For sandbox we tell it explicitly.
  // Never set in production, where app-config must report HOSTED_ACTION.
  action: mode === HostedUiMode.Sandbox ? { assumeHostedActionApp: true } : undefined,
  session: {
    // The browser asks OUR server for a session. The server holds the client secret.
    getSession: async () => {
      const response = await fetch('/api/hosted-auth/client-session', { method: 'POST' });
      if (!response.ok) {
        throw new Error(`Unable to create Hosted UI session (HTTP ${response.status})`);
      }
      return response.json();
    },
  },
};
