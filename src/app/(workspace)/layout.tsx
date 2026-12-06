import { WorkspaceShell } from "@/components/workspace/shell";
import { readProfile } from "@/server/auth/account";
export const dynamic = "force-dynamic";
export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await readProfile();
  return <WorkspaceShell name={profile.name}>{children}</WorkspaceShell>;
}
