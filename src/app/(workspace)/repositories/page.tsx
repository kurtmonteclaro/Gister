import Link from "next/link";
import { FolderGit2 } from "lucide-react";
import { requireUser } from "@/server/auth/account";
import { catalogQuery, pageSize } from "@/server/github/service";
import { buttonVariants } from "@/components/ui/button";
import {
  RepositoryDetails,
  RepositoryPager,
  RepositoryFilters,
} from "@/components/workspace/repository-catalog";
import { RepositoryControls } from "@/components/workspace/repository-controls";
import { EmptyState } from "@/components/ui/states";
export const metadata = { title: "Repositories" };
export default async function RepositoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { client, user } = await requireUser();
  const parsed = catalogQuery.safeParse(await searchParams);
  if (!parsed.success)
    return (
      <p role="alert">
        Invalid repository filters.{" "}
        <Link href="/repositories">Clear filters</Link>
      </p>
    );
  const query = parsed.data;
  let lookup = client
    .from("repositories")
    .select("*", { count: "exact" })
    .eq("owner_id", user.id);
  if (query.q)
    lookup = lookup.ilike(
      "full_name",
      "%" + query.q.replaceAll("_", "\\_") + "%",
    );
  if (query.language)
    lookup = lookup.ilike("language", query.language.replaceAll("_", "\\_"));
  const offset = (query.page - 1) * pageSize;
  const { data, error, count } = await lookup
    .order("full_name")
    .order("id")
    .range(offset, offset + pageSize - 1);
  if (error) throw new Error("Could not load repositories.");
  return (
    <>
      <div className="page-heading heading-row">
        <div>
          <h1>Repositories</h1>
          <p>Public GitHub repositories imported into your workspace.</p>
        </div>
        <Link href="/repositories/connect" className={buttonVariants()}>
          Connect or import repositories
        </Link>
      </div>
      <section className="panel">
        <RepositoryFilters query={query} />
        {data.map((row) => (
          <article className="repository-row" key={row.id}>
            <RepositoryDetails
              fullName={row.full_name}
              description={row.description}
              language={row.language}
              branch={row.default_branch}
              stars={row.stars}
              forks={row.forks}
              updated={row.github_updated_at}
              synced={row.synced_at}
              visibility={row.visibility}
            />
            <RepositoryControls id={row.id} name={row.full_name} />
          </article>
        ))}
        {!data.length && (
          <EmptyState
            icon={FolderGit2}
            title={
              query.q || query.language
                ? "No matching repositories"
                : "No repositories on this page"
            }
          >
            Import a public repository or adjust the filters.
          </EmptyState>
        )}
        <RepositoryPager
          path="/repositories"
          query={query}
          hasNext={offset + pageSize < (count ?? 0)}
        />
      </section>
    </>
  );
}
