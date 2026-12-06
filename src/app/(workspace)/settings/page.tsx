import type { Metadata } from "next";
import { AppearanceSettings } from "@/components/workspace/appearance-settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <div className="page-heading">
        <h1>Settings</h1>
        <p>Manage your preferences on this browser.</p>
      </div>
      <AppearanceSettings />
    </>
  );
}
