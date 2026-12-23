import { addonsSupported, useLogout, useUserInfo } from "@chainit-active/hosted-ui";
import { clearStoredKycHubParentId } from "../lib/kycHubSession.js";
import { navigate } from "../lib/routes.js";
import { Spinner } from "./AppShell.jsx";

function initialsOf(name, email) {
  const source = (name || email || "?").trim();
  return source.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

export function SignedInHome({ onSignedOut }) {
  const { data: userInfo, isLoading, error, refetch } = useUserInfo();
  const logout = useLogout();

  if (isLoading) return <Spinner label="Loading your profile…" />;

  if (error) {
    return (
      <div className="profile" role="alert">
        <p className="muted">We couldn't load your profile.</p>
        <button type="button" className="btn btn--ghost" onClick={() => refetch()}>Try again</button>
      </div>
    );
  }

  const signOut = async () => {
    await logout();
    clearStoredKycHubParentId();
    onSignedOut();
  };

  return (
    <div className="profile">
      {userInfo?.picture
        ? <img className="profile__avatar" src={userInfo.picture} alt="" width={88} height={88} />
        : <div className="profile__avatar profile__avatar--initials">{initialsOf(userInfo?.name, userInfo?.email)}</div>}
      <h2>{userInfo?.name || "Your account"}</h2>
      {userInfo?.email && <p className="muted">{userInfo.email}</p>}
      <div className="profile__actions">
        {addonsSupported && <button type="button" className="btn btn--primary" onClick={() => navigate("/tasks")}>View my tasks</button>}
        <button type="button" className="btn btn--ghost" onClick={signOut}>Sign out</button>
      </div>
    </div>
  );
}
