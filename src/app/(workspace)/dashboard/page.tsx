import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  FolderGit2,
  ListChecks,
  Shield,
  GitPullRequest,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MetricCard } from "@/components/ui/metric-card";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Overview" };

export default function DashboardPage() {
  return (
    <>
      <div className="page-heading heading-row">
        <div>
          <h1>Overview</h1>
          <p>Your repository activity and review status.</p>
        </div>
        <Link href="/guide" className={buttonVariants({ variant: "outline" })}>
          <BookOpen size={16} />
          Workspace guide
        </Link>
      </div>
      <p className="preview-notice">
        <strong>Preview workspace</strong>
        <span>
          GitHub connections and analysis are planned for future releases.
        </span>
      </p>
      <section aria-label="Workspace totals" className="metric-grid">
        <MetricCard
          label="Repositories"
          value={0}
          detail="Connected repositories"
          icon={FolderGit2}
          href="/repositories"
        />
        <MetricCard
          label="Code reviews"
          value={0}
          detail="Completed reviews"
          icon={ListChecks}
          href="/reviews"
        />
        <MetricCard
          label="Security findings"
          value={0}
          detail="Recorded findings"
          icon={Shield}
          href="/security"
        />
        <MetricCard
          label="Pull requests"
          value={0}
          detail="Tracked pull requests"
          icon={GitPullRequest}
          href="/pull-requests"
        />
      </section>
      <section className="panel" aria-labelledby="recent-reviews">
        <div className="panel-heading">
          <h2 id="recent-reviews">Recent reviews</h2>
          <Link
            href="/reviews"
            className={buttonVariants({ variant: "outline" })}
          >
            View all
          </Link>
        </div>
        <EmptyState icon={ListChecks} title="No reviews yet">
          Completed repository reviews will appear here.
        </EmptyState>
      </section>
    </>
  );
}
