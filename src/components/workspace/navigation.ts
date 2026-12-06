import {
  BookOpen,
  FolderGit2,
  GitPullRequest,
  LayoutDashboard,
  Shield,
  ListChecks,
  Sparkles,
  Settings,
} from "lucide-react";

export const workspaceLinks = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/repositories", label: "Repositories", icon: FolderGit2 },
  { href: "/reviews", label: "Code Reviews", icon: ListChecks },
  { href: "/security", label: "Security", icon: Shield },
  { href: "/pull-requests", label: "Pull Requests", icon: GitPullRequest },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export const guideLink = {
  href: "/guide",
  label: "Workspace guide",
  icon: BookOpen,
} as const;
