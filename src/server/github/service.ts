import "server-only";
import { Octokit } from "@octokit/rest";
import { z } from "zod";

export const repoId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const catalogQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  q: z
    .string()
    .trim()
    .max(80)
    .regex(/^[\p{L}\p{N} ._-]*$/u)
    .default(""),
  language: z
    .string()
    .trim()
    .max(40)
    .regex(/^[\p{L}\p{N} .+#_-]*$/u)
    .default(""),
});
export type CatalogQuery = z.infer<typeof catalogQuery>;
export const pageSize = 20;
const segment = z
  .string()
  .regex(/^[\w.-]{1,100}$/)
  .refine((s) => s !== "." && s !== "..");
const sha = z.string().regex(/^[0-9a-f]{40}$/);
const metadata = z.object({
  id: repoId,
  name: segment,
  owner: z.object({ login: segment, id: repoId }),
  private: z.literal(false),
  visibility: z.literal("public"),
  description: z.string().nullable(),
  language: z.string().nullable(),
  default_branch: z.string(),
  updated_at: z.iso.datetime(),
  stargazers_count: z.number().int().nonnegative(),
  forks_count: z.number().int().nonnegative(),
});
export type PublicRepository = z.infer<typeof metadata>;
export class GitHubError extends Error {}
function normalize(error: unknown): never {
  if (error instanceof GitHubError) throw error;
  const parsed = z
    .object({
      status: z.number(),
      response: z
        .object({ headers: z.record(z.string(), z.unknown()) })
        .optional(),
      message: z.string().optional(),
    })
    .safeParse(error);
  if (parsed.success) {
    const { status, response, message } = parsed.data;
    const h = response?.headers ?? {};
    if (
      status === 429 ||
      (status === 403 &&
        (h["x-ratelimit-remaining"] === "0" ||
          h["retry-after"] ||
          /rate limit/i.test(message ?? "")))
    ) {
      const seconds =
        Number(h["retry-after"]) ||
        Math.ceil(Number(h["x-ratelimit-reset"]) - Date.now() / 1000);
      throw new GitHubError(
        "GitHub rate limit reached. Retry " +
          (seconds > 0 && Number.isFinite(seconds)
            ? "in " + Math.ceil(seconds) + " seconds."
            : "later."),
      );
    }
    if (status === 401)
      throw new GitHubError(
        "GitHub authorization expired or was revoked. Reconnect your account.",
      );
    if (status === 404 || status === 403)
      throw new GitHubError(
        "This GitHub resource is unavailable or access was denied.",
      );
  }
  throw new GitHubError(
    "GitHub could not complete the request. Try again later.",
  );
}
function api(token?: string, transport: typeof fetch = fetch) {
  const githubFetch: typeof fetch = async (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : input.toString(),
    );
    if (
      url.origin !== "https://api.github.com" ||
      url.username ||
      url.password ||
      init?.method !== "GET"
    )
      throw new GitHubError("Invalid GitHub request.");
    // Octokit's search serializer preserves literal pluses (e.g. C++). Our query uses spaces between qualifiers.
    if (url.pathname === "/search/repositories")
      url.search = url.search.replaceAll("+", "%2B");
    const response = await transport(url, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.body) return response;
    const limit = 8 * 1024 * 1024;
    let size = 0;
    const bounded = response.body.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          size += chunk.byteLength;
          if (size > limit)
            throw new GitHubError(
              "GitHub response exceeds the supported size.",
            );
          controller.enqueue(chunk);
        },
      }),
    );
    return new Response(bounded, {
      status: response.status,
      headers: response.headers,
    });
  };
  const client = new Octokit({
    auth: token,
    userAgent: "Gister repository integration",
    request: { fetch: githubFetch, redirect: "error" },
    log: { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} },
  });
  client.hook.error("request", normalize);
  return client;
}
export async function githubAccount(token: string, transport?: typeof fetch) {
  const { data } = await api(token, transport).rest.users.getAuthenticated();
  return z.object({ id: repoId, login: segment }).parse(data);
}

// The transport and credential source are independent of the workspace and UI.
export async function githubService(
  token: string,
  expectedId: string,
  transport?: typeof fetch,
) {
  const account = await githubAccount(token, transport);
  if (String(account.id) !== expectedId)
    throw new GitHubError(
      "The connected GitHub identity changed. Reconnect your account.",
    );
  const authenticated = api(token, transport);
  // Content requests have no credentials, including when a repository changes visibility mid-read.
  const publicApi = api(undefined, transport);
  function owned(input: unknown) {
    const row = metadata.safeParse(input);
    if (!row.success || row.data.owner.id !== account.id)
      throw new GitHubError(
        "Choose a public repository owned by your connected account.",
      );
    return row.data;
  }
  async function repository(id: number) {
    const { data } = await authenticated.request(
      "GET /repositories/{repository_id}",
      { repository_id: repoId.parse(id) },
    );
    const row = owned(data);
    if (row.id !== id) throw new GitHubError("Repository identity changed.");
    return row;
  }
  async function coords(id: number) {
    const row = await repository(id);
    return { owner: row.owner.login, repo: row.name };
  }
  return {
    repository,
    async list(input: CatalogQuery) {
      const { page, q, language } = catalogQuery.parse(input);
      if (q || language) {
        if ((page - 1) * pageSize >= 1000)
          throw new GitHubError(
            "Narrow the search to see more matching repositories.",
          );
        const query = [
          q && q + " in:name,description",
          "user:" + account.login,
          "is:public",
          language && 'language:"' + language + '"',
        ]
          .filter(Boolean)
          .join(" ");
        const result = await authenticated.rest.search.repos({
          q: query,
          page,
          per_page: pageSize,
        });
        return {
          rows: result.data.items.map(owned),
          hasNext: page * pageSize < Math.min(1000, result.data.total_count),
        };
      }
      const result = await authenticated.rest.repos.listForAuthenticatedUser({
        visibility: "public",
        affiliation: "owner",
        sort: "full_name",
        per_page: pageSize,
        page,
      });
      return {
        rows: result.data.map(owned),
        hasNext: /rel="next"/.test(result.headers.link ?? ""),
      };
    },
    async branches(id: number, page = 1) {
      const result = await publicApi.rest.repos.listBranches({
        ...(await coords(id)),
        page: catalogQuery.shape.page.parse(page),
        per_page: pageSize,
      });
      return {
        rows: result.data.map((b) => ({ name: b.name, sha: b.commit.sha })),
        hasNext: /rel="next"/.test(result.headers.link ?? ""),
      };
    },
    async tree(id: number, treeSha: string) {
      const { data } = await publicApi.rest.git.getTree({
        ...(await coords(id)),
        tree_sha: sha.parse(treeSha),
      });
      return {
        entries: data.tree.map(({ path, mode, type, sha, size }) => ({
          path,
          mode,
          type,
          sha,
          size,
        })),
        truncated: data.truncated,
      };
    },
    async file(id: number, path: string, commit: string) {
      const parts = z.string().min(1).max(1024).parse(path).split("/");
      if (
        parts.some(
          (p) => !p || p === "." || p === ".." || /[\\%\x00-\x1f]/.test(p),
        ) ||
        parts.length > 32
      )
        throw new GitHubError("Invalid repository path.");
      const location = await coords(id);
      // Resolve through git trees to reject symlinks, submodules and directories.
      let treeSha = (
        await publicApi.rest.git.getCommit({
          ...location,
          commit_sha: sha.parse(commit),
        })
      ).data.tree.sha;
      for (const [index, part] of parts.entries()) {
        const { data } = await publicApi.rest.git.getTree({
          ...location,
          tree_sha: treeSha,
        });
        const entry = data.tree.find((e) => e.path === part);
        if (!entry?.sha) throw new GitHubError("File unavailable.");
        if (index < parts.length - 1 && entry.type === "tree") {
          treeSha = sha.parse(entry.sha);
          continue;
        }
        if (
          index !== parts.length - 1 ||
          !["100644", "100755"].includes(entry.mode ?? "") ||
          entry.size == null ||
          entry.size > 262144
        )
          throw new GitHubError(
            "Only regular files up to 256 KiB are supported.",
          );
        const blob = (
          await publicApi.rest.git.getBlob({
            ...location,
            file_sha: sha.parse(entry.sha),
          })
        ).data;
        if (
          blob.encoding !== "base64" ||
          blob.size == null ||
          blob.size > 262144 ||
          blob.content.length > 370000
        )
          throw new GitHubError("Unsupported file content.");
        const bytes = Buffer.from(blob.content, "base64");
        if (bytes.length !== entry.size || bytes.includes(0))
          throw new GitHubError("Only text files are supported.");
        try {
          return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw new GitHubError("Only UTF-8 files are supported.");
        }
      }
      throw new GitHubError("File unavailable.");
    },
  };
}
