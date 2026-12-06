import Link from "next/link";
import {
  BookOpen,
  FolderGit2,
  GitPullRequest,
  ListFilter,
  ScanLine,
  Terminal,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/workspace/empty-state";
import { ReviewArt } from "@/components/workspace/review-art";

const metrics = [
  {
    title: "Repositories",
    detail: "Connected repositories",
    href: "/repositories",
    icon: FolderGit2,
    color: "orange",
  },
  {
    title: "Code reviews",
    detail: "Total reviews",
    href: "/reviews",
    icon: GitPullRequest,
    color: "violet",
  },
  {
    title: "Open findings",
    detail: "Across all repositories",
    href: "/findings",
    icon: ScanLine,
    color: "mint",
  },
] as const;

export default function OverviewPage() {
  return (
    <>
      <div className="page-heading">
        <h1>Workspace overview</h1>
        <p>Ship better code with intelligent code reviews.</p>
      </div>
      <section className="welcome-panel" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <div className="welcome-label">
            <Terminal size={15} />
            Getting started
          </div>
          <h2 id="welcome-title">Welcome to Gister.</h2>
          <p>
            Get to know your workspace and see how a repository becomes an
            actionable code review.
          </p>
          <Link href="/guide" className={buttonVariants()}>
            <BookOpen size={16} />
            Open workspace guide
          </Link>
        </div>
        <ReviewArt />
      </section>
      <section aria-label="Workspace totals" className="metrics">
        {metrics.map(({ title, detail, href, icon: Icon, color }) => (
          <Link href={href} key={href} className="metric-link">
            <Card className="metric-card">
              <div className="metric-title">
                <span className={`metric-icon ${color}`}>
                  <Icon size={17} />
                </span>
                {title}
              </div>
              <strong>0</strong>
              <span className="metric-detail">{detail}</span>
            </Card>
          </Link>
        ))}
      </section>
      <section aria-labelledby="recent-title">
        <Card className="reviews-card">
          <div className="section-bar">
            <div>
              <ListFilter size={17} aria-hidden="true" />
              <h2 id="recent-title">Recent reviews</h2>
            </div>
            <Link
              href="/reviews"
              className={buttonVariants({ variant: "outline" })}
            >
              View all
            </Link>
          </div>
          <EmptyState icon={GitPullRequest} title="No reviews yet">
            Your repository reviews will appear here.
          </EmptyState>
        </Card>
      </section>
    </>
  );
}
