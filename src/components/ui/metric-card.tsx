import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card } from "./card";

export function MetricCard({
  label,
  value,
  detail,
  href,
  icon: Icon,
}: Readonly<{
  label: string;
  value: number | string;
  detail: string;
  href: string;
  icon: LucideIcon;
}>) {
  return (
    <Link href={href} className="metric-link">
      <Card className="metric-card">
        <span className="metric-label">
          {label}
          <Icon size={16} aria-hidden="true" />
        </span>
        <strong>{value}</strong>
        <span className="muted">{detail}</span>
      </Card>
    </Link>
  );
}
