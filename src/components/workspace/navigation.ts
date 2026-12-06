import {
  BookOpen,
  FolderGit2,
  GitPullRequest,
  LayoutDashboard,
  ScanLine,
} from "lucide-react";

export const workspaceLinks = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/repositories", label: "Repositories", icon: FolderGit2 },
  { href: "/reviews", label: "Code reviews", icon: GitPullRequest },
  { href: "/findings", label: "Findings", icon: ScanLine },
] as const;

export const guideLink = {
  href: "/guide",
  label: "Workspace guide",
  icon: BookOpen,
} as const;
