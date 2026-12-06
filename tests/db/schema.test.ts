import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const alice = "00000000-0000-4000-8000-000000000001";
const bob = "00000000-0000-4000-8000-000000000002";
const commit = "a".repeat(40);
const requestKey = "00000000-0000-4000-8000-000000000003";

describe("initial Supabase migration", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await PGlite.create();
    // Supply the identity objects normally provisioned by Supabase Auth.
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
    `);
    await db.exec(
      await readFile(
        "supabase/migrations/20261206000100_initial_schema.sql",
        "utf8",
      ),
    );
    for (const owner of [alice, bob]) {
      await db.query("insert into auth.users values ($1)", [owner]);
      await db.query(
        "insert into repositories (owner_id, github_repository_id, full_name) values ($1, 7, 'example/repo')",
        [owner],
      );
    }
    await db.query(
      "insert into review_runs (repository_id, request_key, commit_sha) select id, $1, $2 from repositories",
      [requestKey, commit],
    );
    await db.exec(
      "insert into findings (review_id, source, severity, title, file_path) select id, 'semgrep', 'low', 'Example', 'src/app.ts' from review_runs",
    );
  }, 30000);
  afterAll(async () => {
    await db?.close();
  });

  it("limits all three tables to the signed-in owner, including shared GitHub repositories", async () => {
    for (const owner of [alice, bob]) {
      const expected = await db.query(
        `select r.id, v.id as review, f.id as finding from repositories r
        join review_runs v on v.repository_id = r.id join findings f on f.review_id = v.id where r.owner_id = $1`,
        [owner],
      );
      await db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
          owner,
        ]);
        // Independent reads detect child-table leakage even when the parent policy works.
        const actual = await tx.query(
          "select r.id, v.id as review, f.id as finding from repositories r cross join review_runs v cross join findings f",
        );
        expect(actual.rows).toEqual(expected.rows);
      });
    }
  });

  it("denies anonymous reads and authenticated writes", async () => {
    for (const table of ["repositories", "review_runs", "findings"]) {
      await expect(
        db.transaction(async (tx) => {
          await tx.exec("set local role anon");
          await tx.exec(`select id from ${table}`);
        }),
      ).rejects.toThrow(/permission denied/i);
      await expect(
        db.transaction(async (tx) => {
          await tx.exec("set local role authenticated");
          await tx.exec(`delete from ${table}`);
        }),
      ).rejects.toThrow(/permission denied/i);
    }
  });

  it("rejects duplicate submissions and terminal runs without timestamps", async () => {
    await expect(
      db.query(
        "insert into review_runs (repository_id, request_key, commit_sha) select id, $1, $2 from repositories limit 1",
        [requestKey, commit],
      ),
    ).rejects.toThrow(/unique constraint/i);
    await expect(
      db.exec("update review_runs set status = 'completed'"),
    ).rejects.toThrow(/check constraint/i);
  });
});
