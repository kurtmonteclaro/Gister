"use client";

import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { ThemeSwitcher, setTheme } from "@/components/ui/theme-switcher";
import { useToast } from "@/components/ui/toast";

export function AppearanceSettings() {
  const toast = useToast();
  return (
    <section className="panel settings-panel" aria-labelledby="appearance">
      <div className="panel-heading">
        <h2 id="appearance">Appearance</h2>
      </div>
      <div className="setting-row">
        <div>
          <h3>Color theme</h3>
          <p>Choose a theme or follow your device preference.</p>
        </div>
        <ThemeSwitcher />
      </div>
      <div className="setting-row">
        <div>
          <h3>Reset appearance</h3>
          <p>Return this browser to the system theme.</p>
        </div>
        <ConfirmationDialog
          trigger="Reset theme"
          title="Reset appearance?"
          description="The workspace and landing page will follow your device theme."
          confirmLabel="Reset appearance"
          onConfirm={() => {
            setTheme("system");
            toast("Appearance reset to the system theme.");
          }}
        />
      </div>
    </section>
  );
}
