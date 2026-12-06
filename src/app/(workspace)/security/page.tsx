import { readSettings } from "@/server/auth/account";
import type { Metadata } from "next";
import { FindingsTable } from "@/components/workspace/findings-table";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const settings = await readSettings();
  return (
    <>
      <div className="page-heading">
        <h1>Security</h1>
        <p>Find and prioritize security findings across your repositories.</p>
      </div>
      <FindingsTable
        rows={[]}
        initialSeverity={settings.default_severity ?? "all"}
        label="Security findings"
      />
    </>
  );
}
