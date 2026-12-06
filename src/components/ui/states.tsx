import { AlertCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: Readonly<{
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}>) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={21} aria-hidden="true" />
      </span>
      <p className="empty-title">{title}</p>
      <p>{children}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="skeleton-panel">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="skeleton-heading" />
      <div aria-hidden="true" className="skeleton-line" />
      <div aria-hidden="true" className="skeleton-line" />
    </div>
  );
}

export function ErrorState({
  title,
  children,
  action,
}: Readonly<{ title: string; children: ReactNode; action: ReactNode }>) {
  return (
    <div role="alert" className="panel">
      <EmptyState icon={AlertCircle} title={title} action={action}>
        {children}
      </EmptyState>
    </div>
  );
}
