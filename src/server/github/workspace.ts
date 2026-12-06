import "server-only";
import { requireUser } from "@/server/auth/account";
import { credential } from "./storage";
import { githubService, GitHubError } from "./service";
export async function connectedGitHub(owner: string) {
  const connection = await credential(owner);
  return {
    connection,
    api: await githubService(connection.token, connection.github_user_id),
  };
}
export function displayError(error: unknown) {
  return error instanceof GitHubError
    ? error.message
    : "Repository data is unavailable. Check the connection and try again.";
}
export async function importedCount() {
  const { client, user } = await requireUser();
  const { count, error } = await client
    .from("repositories")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id);
  if (error || count === null) throw new Error("Repository count unavailable.");
  return count;
}
