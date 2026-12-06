import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FolderGit2, GitPullRequest, ScanLine } from "lucide-react";
import { EmptyState } from "@/components/workspace/empty-state";
import { Card } from "@/components/ui/card";

const sections = {
  repositories: {
    title: "Repositories",
    description: "GitHub repositories connected to your workspace.",
    emptyTitle: "No connected repositories",
    emptyDescription: "Connected GitHub repositories will appear here.",
    icon: FolderGit2,
  },
  reviews: {
    title: "Code reviews",
    description: "Review history for your repositories.",
    emptyTitle: "No reviews yet",
    emptyDescription:
      "Reviews will appear here once repository scanning is available.",
    icon: GitPullRequest,
  },
  findings: {
    title: "Findings",
    description:
      "Bugs, security issues, and code quality findings from your reviews.",
    emptyTitle: "No findings yet",
    emptyDescription: "Completed reviews will list their findings here.",
    icon: ScanLine,
  },
} as const;

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

type PageProps = { params: Promise<{ section: string }> };

async function getSection({ params }: PageProps) {
  const { section } = await params;
  if (!Object.hasOwn(sections, section)) notFound();
  return sections[section as keyof typeof sections];
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  return { title: (await getSection(props)).title };
}

export default async function SectionPage(props: PageProps) {
  const section = await getSection(props);
  return (
    <>
      <div className="page-heading">
        <h1>{section.title}</h1>
        <p>{section.description}</p>
      </div>
      <Card>
        <EmptyState icon={section.icon} title={section.emptyTitle}>
          {section.emptyDescription}
        </EmptyState>
      </Card>
    </>
  );
}
