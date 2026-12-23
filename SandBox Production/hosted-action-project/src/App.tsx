import { Route, Routes } from 'react-router-dom';
import { ActionLayout, ActionNotice } from './components/ActionLayout';
import { KycInvitePage } from './pages/KycInvitePage';

export default function App() {
  return (
    <Routes>
      {/* Register this exact route as the Hosted Action "Action page URL" in the portal */}
      <Route path="/a" element={<KycInvitePage />} />
      {/* Kept as an alias so existing links keep working */}
      <Route path="/kyc/invite" element={<KycInvitePage />} />
      <Route
        path="*"
        element={
          <ActionLayout>
            <ActionNotice title="Open your invitation link">
              This page opens from the link in your invitation email. It needs the unique code
              (<code>?code=</code>) from that link.
            </ActionNotice>
          </ActionLayout>
        }
      />
    </Routes>
  );
}
