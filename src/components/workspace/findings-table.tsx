"use client";

import { useState } from "react";
import { Shield } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { FilterSelect, SearchInput } from "@/components/ui/collection-controls";
import { DataTable, type Column } from "@/components/ui/data-table";
import {
  severities,
  SeverityIndicator,
  type Severity,
} from "@/components/ui/severity";
import { EmptyState } from "@/components/ui/states";

export type FindingRow = {
  id: string;
  title: string;
  severity: Severity;
  file: string;
};
const columns: readonly Column<FindingRow>[] = [
  { label: "Finding", render: (row) => <strong>{row.title}</strong> },
  {
    label: "Severity",
    render: (row) => <SeverityIndicator severity={row.severity} />,
  },
  { label: "Location", render: (row) => <code>{row.file}</code> },
];
const options = [
  { value: "all", label: "All severities" },
  ...severities.map((severity) => ({
    value: severity,
    label: severity.charAt(0).toUpperCase() + severity.slice(1),
  })),
];

export function FindingsTable({
  rows,
  label,
  initialSeverity = "all",
}: {
  rows: readonly FindingRow[];
  label: string;
  initialSeverity?: Severity | "all";
}) {
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState<string>(initialSeverity);
  const search = query.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (severity === "all" || severity === row.severity) &&
      (row.title.toLowerCase().includes(search) ||
        row.file.toLowerCase().includes(search)),
  );
  const hasFilters = Boolean(search || severity !== "all");

  return (
    <div className="panel findings-panel">
      <div className="collection-toolbar">
        <SearchInput
          label="Search findings"
          value={query}
          onChange={setQuery}
        />
        <FilterSelect
          label="Filter by severity"
          value={severity}
          options={options}
          onChange={setSeverity}
        />
        <p className="collection-count" role="status">
          {filtered.length} {filtered.length === 1 ? "finding" : "findings"}
        </p>
      </div>
      <DataTable
        label={label}
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        empty={
          hasFilters ? (
            <EmptyState
              icon={Shield}
              title="No matching findings"
              action={
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline" })}
                  onClick={() => {
                    setQuery("");
                    setSeverity("all");
                  }}
                >
                  Clear filters
                </button>
              }
            >
              Try a different search or severity.
            </EmptyState>
          ) : (
            <EmptyState icon={Shield} title="No findings yet">
              Security findings will appear after repository analysis is
              available.
            </EmptyState>
          )
        }
      />
    </div>
  );
}
