import type { Metadata } from "next";
import { AppearanceSettings } from "@/components/workspace/appearance-settings";
import { SubmitButton } from "@/components/ui/submit-button";
import { severities } from "@/components/ui/severity";
import { readProfile, readSettings } from "@/server/auth/account";
import { saveDisplayName, saveSeverity } from "./actions";
export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const [profile, settings, params] = await Promise.all([
    readProfile(),
    readSettings(),
    searchParams,
  ]);
  return (
    <>
      <div className="page-heading">
        <h1>Settings</h1>
        <p>Manage your account and workspace preferences.</p>
      </div>
      {params.error && (
        <p role="alert">
          {params.error === "signout"
            ? "Sign-out failed. Try again."
            : "Changes could not be saved. Check your selection and try again."}
        </p>
      )}
      {params.saved && <p role="status">Account preferences saved.</p>}
      <section className="panel settings-panel">
        <div className="panel-heading">
          <h2>Account</h2>
        </div>
        <div className="setting-row">
          <h3>Account email</h3>
          <span>{profile.email ?? "Unavailable"}</span>
        </div>
        <form action={saveDisplayName} className="setting-row">
          <label>
            Display name{" "}
            <input
              className="search-input"
              name="display_name"
              defaultValue={profile.displayName ?? ""}
              placeholder={profile.name}
              maxLength={80}
            />
          </label>
          <SubmitButton label="Save name" pendingLabel="Saving…" />
        </form>
        <form action={saveSeverity} className="setting-row">
          <label>
            Default security severity{" "}
            <select
              className="filter-select"
              name="severity"
              defaultValue={settings.default_severity ?? "all"}
            >
              <option value="all">All severities</option>
              {severities.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <SubmitButton label="Save severity" pendingLabel="Saving…" />
        </form>
      </section>
      <AppearanceSettings />
    </>
  );
}
