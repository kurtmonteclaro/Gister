export const severities = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
] as const;
export type Severity = (typeof severities)[number];

export function SeverityIndicator({ severity }: { severity: Severity }) {
  return (
    <span className="severity" data-severity={severity}>
      <span aria-hidden="true" />
      {severity}
    </span>
  );
}
