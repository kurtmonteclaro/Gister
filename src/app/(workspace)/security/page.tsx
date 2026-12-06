import type { Metadata } from "next";
import { FindingsTable } from "@/components/workspace/findings-table";

export const metadata: Metadata = { title: "Security" };

export default function SecurityPage() {
  return (
    <>
      <div className="page-heading">
        <h1>Security</h1>
        <p>Find and prioritize security findings across your repositories.</p>
      </div>
      <FindingsTable rows={[]} label="Security findings" />
    </>
  );
}
