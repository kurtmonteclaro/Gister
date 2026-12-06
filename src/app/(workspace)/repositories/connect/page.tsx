import Link from "next/link";
import { FolderGit2 } from "lucide-react";
import { requireUser } from "@/server/auth/account";
import { catalogQuery, type PublicRepository } from "@/server/github/service";
import { connectedGitHub, displayError } from "@/server/github/workspace";
import {
  RepositoryFilters,
  RepositoryPager,
} from "@/components/workspace/repository-catalog";
import { ImportPicker } from "@/components/workspace/repository-controls";
import { EmptyState } from "@/components/ui/states";
import { SubmitButton } from "@/components/ui/submit-button";
import { connectAccount } from "../actions";
export const metadata = { title: "Import repositories" };
export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { client, user } = await requireUser();
  const params = await searchParams;
  const parsed = catalogQuery.safeParse(params);
  if (!parsed.success)
    return (
      <p role="alert">
        Invalid repository filters.{" "}
        <Link href="/repositories/connect">Clear filters</Link>
      </p>
    );
  const query = parsed.data;
  let rows: PublicRepository[] = [];
  let imported: Record<number, string | null> = {};
  let hasNext = false;
  let error = "";
  try {
    const { api } = await connectedGitHub(user.id);
    const page = await api.list(query);
    rows = page.rows;
    hasNext = page.hasNext;
    if (rows.length) {
      const result = await client
        .from("repositories")
        .select("github_repository_id,synced_at")
        .eq("owner_id", user.id)
        .in(
          "github_repository_id",
          rows.map((row) => row.id),
        );
      if (result.error) throw new Error("Lookup failed");
      imported = Object.fromEntries(
        result.data.map((row) => [row.github_repository_id, row.synced_at]),
      );
    }
  } catch (cause) {
    error = displayError(cause);
  }
  return (
    <>
      <div className="page-heading heading-row">
        <div>
          <h1>Import repositories</h1>
          <p>
            Connect GitHub to browse public repositories you own. Gister stores
            an encrypted GitHub credential so you can import and sync them.
          </p>
        </div>
        <Link href="/repositories">Back to repositories</Link>
      </div>
      <form className="collection-toolbar" action={connectAccount}>
        <SubmitButton
          label="Authorize GitHub connection"
          pendingLabel="Opening GitHub…"
        />
      </form>
      {params.notice === "connection" && (
        <p role="alert">
          Connection failed. Use the same GitHub account you signed in with and
          check the provider callback settings.
        </p>
      )}
      <section className="panel">
        <RepositoryFilters query={query} />
        {error ? (
          <p className="repository-row" role="status">
            {error}
          </p>
        ) : (
          <>
            <ImportPicker
              key={JSON.stringify(query)}
              rows={rows}
              imported={imported}
            />
            {!rows.length && (
              <EmptyState
                icon={FolderGit2}
                title="No matching public repositories"
              >
                Try another search or language.
              </EmptyState>
            )}
            <RepositoryPager
              path="/repositories/connect"
              query={query}
              hasNext={hasNext}
            />
          </>
        )}
      </section>
    </>
  );
}
