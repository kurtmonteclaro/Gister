import type { Metadata } from "next";
import Link from "next/link";
import { FolderGit2, GitPullRequest, ScanLine } from "lucide-react";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Workspace guide" };
const topics = [
  {
    title: "Repositories",
    icon: FolderGit2,
    color: "orange",
    copy: "Each connection will identify a GitHub repository you can access. A review will use a specific commit so its findings correspond to the code you reviewed.",
    href: "/repositories",
    link: "View repositories",
  },
  {
    title: "Code reviews",
    icon: GitPullRequest,
    color: "violet",
    copy: "A review will track one analysis from queue to completion. Background workers will inspect source files as data and record the result against the commit.",
    href: "/reviews",
    link: "View code reviews",
  },
  {
    title: "Findings",
    icon: ScanLine,
    color: "mint",
    copy: "Each finding will describe an issue, its severity, and the affected file. Findings belong to the review that produced them.",
    href: "/findings",
    link: "View findings",
  },
] as const;

export default function GuidePage() {
  return (
    <>
      <div className="page-heading">
        <h1>Workspace guide</h1>
        <p>
          This local preview introduces the review workflow. GitHub connections
          and scanning are planned for later phases.
        </p>
      </div>
      <Card className="guide-list">
        {topics.map(({ title, icon: Icon, color, copy, href, link }) => (
          <section key={href} className="guide-entry">
            <span className={`metric-icon ${color}`}>
              <Icon size={17} />
            </span>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
              <Link href={href}>{link}</Link>
            </div>
          </section>
        ))}
      </Card>
    </>
  );
}
