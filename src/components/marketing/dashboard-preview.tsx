import {
  GitBranch,
  LayoutDashboard,
  ListChecks,
  Shield,
  FolderGit2,
} from "lucide-react";
import {
  FindingsTable,
  type FindingRow,
} from "@/components/workspace/findings-table";

const exampleFindings: readonly FindingRow[] = [
  {
    id: "timeout",
    title: "Set a timeout on the upstream request",
    severity: "high",
    file: "src/api/client.ts:42",
  },
  {
    id: "session",
    title: "Remove session metadata from logs",
    severity: "medium",
    file: "src/auth/session.ts:18",
  },
  {
    id: "name",
    title: "Handle an empty display name",
    severity: "low",
    file: "src/users/profile.ts:26",
  },
];

export function DashboardPreview() {
  return (
    <section
      className="dashboard-preview marketing-wrap"
      aria-labelledby="preview-title"
    >
      <div className="preview-window">
        <div className="preview-titlebar">
          <div className="preview-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <h2 id="preview-title">Workspace preview</h2>
          <span className="demo-label">Demo data</span>
        </div>
        <div className="preview-body">
          <div className="preview-sidebar" aria-hidden="true">
            <span className="preview-project">
              <span className="avatar">A</span> Acme workspace
            </span>
            <span>
              <LayoutDashboard size={15} />
              Overview
            </span>
            <span>
              <FolderGit2 size={15} />
              Repositories
            </span>
            <span className="preview-active">
              <ListChecks size={15} />
              Code Reviews
            </span>
            <span>
              <Shield size={15} />
              Security
            </span>
          </div>
          <div className="preview-content">
            <div className="preview-repo">
              <GitBranch size={15} aria-hidden="true" />
              <code>acme / storefront</code>
            </div>
            <div className="preview-heading">
              <h3>Review findings</h3>
              <span className="review-status">
                <span aria-hidden="true" />
                Review complete
              </span>
            </div>
            <FindingsTable
              rows={exampleFindings}
              label="Example review findings"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
