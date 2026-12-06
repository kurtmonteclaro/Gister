import { describe, expect, it, vi } from "vitest";
import { githubService } from "../../src/server/github/service";
vi.mock("server-only", () => ({}));
const sha = "a".repeat(40);
const repo = {
  id: 42,
  owner: { id: 7, login: "octocat" },
  name: "project",
  private: false,
  visibility: "public",
  description: "Example",
  language: "TypeScript",
  default_branch: "main",
  updated_at: "2026-12-01T00:00:00Z",
  stargazers_count: 3,
  forks_count: 1,
};
function github(routes: Record<string, (url: URL) => Response> = {}) {
  const calls: { path: string; auth: string | null }[] = [];
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    expect(url.origin).toBe("https://api.github.com");
    expect(init?.method).toBe("GET");
    expect(init?.redirect).toBe("error");
    calls.push({
      path: url.pathname,
      auth: new Headers(init?.headers).get("authorization"),
    });
    const handler = routes[url.pathname];
    if (handler) return handler(url);
    if (url.pathname === "/user")
      return Response.json({ id: 7, login: "octocat" });
    if (url.pathname === "/repositories/42") return Response.json(repo);
    throw Error("Unexpected GitHub endpoint");
  };
  return {
    calls,
    service: (expected = "7") => githubService("fixture", expected, transport),
  };
}
describe("Octokit public repository adapter", () => {
  it("paginates owner repositories and searches globally with a language filter", async () => {
    const fixture = github({
      "/user/repos": (url) => {
        expect(url.searchParams.get("affiliation")).toBe("owner");
        expect(url.searchParams.get("visibility")).toBe("public");
        expect(url.searchParams.get("page")).toBe("2");
        return Response.json([repo], {
          headers: { link: '<https://example.invalid/untrusted>; rel="next"' },
        });
      },
      "/search/repositories": (url) => {
        expect(url.searchParams.get("q")).toContain(
          'user:octocat is:public language:"C++"',
        );
        return Response.json({ total_count: 1, items: [repo] });
      },
    });
    const api = await fixture.service();
    expect(await api.list({ q: "", language: "", page: 2 })).toMatchObject({
      hasNext: true,
      rows: [repo],
    });
    expect(
      await api.list({ q: "project", language: "C++", page: 1 }),
    ).toMatchObject({ hasNext: false, rows: [repo] });
    await expect(
      api.list({ q: "user:other", language: "", page: 1 }),
    ).rejects.toThrow();
    expect(fixture.calls).toHaveLength(3);
  });
  it("rejects revoked credentials, mismatched accounts, transferred and private repositories", async () => {
    await expect(github().service("8")).rejects.toThrow(/identity changed/);
    await expect(
      github({ "/user": () => Response.json({}, { status: 401 }) }).service(),
    ).rejects.toThrow(/revoked/);
    for (const candidate of [
      { ...repo, owner: { id: 8, login: "other" } },
      { ...repo, private: true },
      { ...repo, visibility: "internal" },
    ]) {
      const api = await github({
        "/repositories/42": () => Response.json(candidate),
      }).service();
      await expect(api.repository(42)).rejects.toThrow(
        /public repository owned/,
      );
    }
  });
  it("reports rate limits without retrying or leaking the raw payload", async () => {
    const fixture = github({
      "/user/repos": () =>
        Response.json(
          { message: "sensitive" },
          {
            status: 403,
            headers: { "x-ratelimit-remaining": "0", "retry-after": "60" },
          },
        ),
    });
    await expect(
      (await fixture.service()).list({ q: "", language: "", page: 1 }),
    ).rejects.toThrow("Retry in 60 seconds");
    expect(fixture.calls).toHaveLength(2);
  });
  it("reads branches, trees and UTF-8 file bytes only through fixed anonymous content endpoints", async () => {
    const prefix = "/repos/octocat/project";
    const fixture = github({
      [prefix + "/branches"]: (url) => {
        expect(url.searchParams.get("page")).toBe("2");
        return Response.json([{ name: "main", commit: { sha } }]);
      },
      [prefix + "/git/commits/" + sha]: () => Response.json({ tree: { sha } }),
      [prefix + "/git/trees/" + sha]: () =>
        Response.json({
          truncated: false,
          tree: [
            { path: "code.ts", mode: "100644", type: "blob", sha, size: 4 },
            { path: "symlink", mode: "120000", type: "blob", sha, size: 4 },
          ],
        }),
      [prefix + "/git/blobs/" + sha]: () =>
        Response.json({
          encoding: "base64",
          size: 4,
          content: Buffer.from("code").toString("base64"),
        }),
    });
    const api = await fixture.service();
    expect(await api.branches(42, 2)).toMatchObject({
      rows: [{ name: "main", sha }],
    });
    expect((await api.tree(42, sha)).entries).toHaveLength(2);
    expect(await api.file(42, "code.ts", sha)).toBe("code");
    await expect(api.file(42, "symlink", sha)).rejects.toThrow(/regular files/);
    await expect(api.file(42, "../secret", sha)).rejects.toThrow(
      /Invalid repository path/,
    );
    await expect(api.tree(42, "https://example.test")).rejects.toThrow();
    expect(
      fixture.calls
        .filter((c) => c.path.startsWith(prefix))
        .every((c) => c.auth === null),
    ).toBe(true);
  });
});
