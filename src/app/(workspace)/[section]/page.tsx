import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { FolderGit2, GitPullRequest, ListChecks, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/ui/states";

const sections = {
  repositories: {
    title: "Repositories",
    description: "Manage GitHub repositories in your workspace.",
    emptyTitle: "No connected repositories",
    emptyDescription:
      "GitHub repository connections are planned for a future release.",
    icon: FolderGit2,
  },
  reviews: {
    title: "Code Reviews",
    description: "Browse review runs and their results.",
    emptyTitle: "No reviews yet",
    emptyDescription: "Completed repository reviews will appear here.",
    icon: ListChecks,
  },
  "pull-requests": {
    title: "Pull Requests",
    description: "Track pull requests and their review status.",
    emptyTitle: "No pull requests yet",
    emptyDescription:
      "Pull request activity will appear after the GitHub integration is available.",
    icon: GitPullRequest,
  },
  assistant: {
    title: "AI Assistant",
    description: "Explore the context behind findings and suggested fixes.",
    emptyTitle: "AI Assistant is planned",
    emptyDescription:
      "Repository-aware help will become available with Gemini review support.",
    icon: Sparkles,
  },
} as const;

export const dynamicParams = false;
export function generateStaticParams() {
  return [...Object.keys(sections), "findings"].map((section) => ({ section }));
}

type PageProps = { params: Promise<{ section: string }> };

async function getSection({ params }: PageProps) {
  const { section } = await params;
  if (section === "findings") permanentRedirect("/security");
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
      <div className="panel">
        <EmptyState icon={section.icon} title={section.emptyTitle}>
          {section.emptyDescription}
        </EmptyState>
      </div>
    </>
  );
}
