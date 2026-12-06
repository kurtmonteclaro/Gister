import Link from "next/link";
import type { CatalogQuery } from "@/server/github/service";
import { buttonVariants } from "@/components/ui/button";
export function RepositoryFilters({ query }: { query: CatalogQuery }) {
  return (
    <form className="collection-toolbar" method="get">
      <label className="search-input">
        <span className="sr-only">Repository name</span>
        <input
          name="q"
          type="search"
          placeholder="Search repositories"
          maxLength={80}
          defaultValue={query.q}
        />
      </label>
      <label className="search-input">
        <span className="sr-only">Language</span>
        <input
          name="language"
          placeholder="Language, e.g. TypeScript"
          maxLength={40}
          defaultValue={query.language}
        />
      </label>
      <button className={buttonVariants({ variant: "outline" })}>
        Apply filters
      </button>
    </form>
  );
}
export function RepositoryPager({
  query,
  hasNext,
  path,
}: {
  query: CatalogQuery;
  hasNext: boolean;
  path: string;
}) {
  const href = (page: number) =>
    path +
    "?" +
    new URLSearchParams({
      q: query.q,
      language: query.language,
      page: String(page),
    });
  return (
    <nav className="collection-toolbar" aria-label="Repository pages">
      {query.page > 1 && (
        <Link
          className={buttonVariants({ variant: "outline" })}
          href={href(query.page - 1)}
        >
          Previous
        </Link>
      )}
      <span>Page {query.page}</span>
      {hasNext && (
        <Link
          className={buttonVariants({ variant: "outline" })}
          href={href(query.page + 1)}
        >
          Next
        </Link>
      )}
    </nav>
  );
}
export function RepositoryDetails({
  fullName,
  description,
  language,
  branch,
  stars,
  forks,
  updated,
  synced,
  visibility,
}: {
  fullName: string;
  description: string | null;
  language: string | null;
  branch: string | null;
  stars: number | null;
  forks: number | null;
  updated: string | null;
  synced: string | null;
  visibility: string | null;
}) {
  const [owner, name] = fullName.split("/");
  const valid =
    /^[\w.-]+\/[\w.-]+$/.test(fullName) &&
    ![owner, name].some((p) => p === "." || p === "..");
  return (
    <div className="repo-details">
      <h3>
        {valid ? (
          <a
            href={"https://github.com/" + fullName}
            target="_blank"
            rel="noreferrer"
          >
            {fullName}
          </a>
        ) : (
          fullName
        )}
      </h3>
      {description && <p>{description}</p>}
      <dl>
        {Object.entries({
          Visibility: visibility ?? "Awaiting sync",
          Language: language ?? "Unspecified",
          Branch: branch ?? "—",
          Stars: stars ?? "—",
          Forks: forks ?? "—",
          Updated: updated?.slice(0, 10) ?? "—",
          Synced: synced
            ? new Date(synced).toISOString().replace("T", " ").slice(0, 16) +
              " UTC"
            : "Never",
        }).map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
