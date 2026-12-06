import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const alice = "00000000-0000-4000-8000-000000000001";
const bob = "00000000-0000-4000-8000-000000000002";
const commit = "a".repeat(40);
const requestKey = "00000000-0000-4000-8000-000000000003";

const authFixture = `
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
      create table auth.identities(user_id uuid references auth.users on delete cascade, provider text, provider_id text);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
    `;
const repositoriesMigration =
  "supabase/migrations/20261207000200_repository_access.sql";
const baseline = "supabase/migrations/20261206000100_initial_schema.sql";
const upgrade = "supabase/migrations/20261207000100_identity_and_reviews.sql";

it("installs the entire schema on an empty project with RLS and no anonymous table access", async () => {
  const fresh = await PGlite.create();
  try {
    await fresh.exec(authFixture);
    for (const migration of [baseline, upgrade, repositoriesMigration])
      await fresh.exec(await readFile(migration, "utf8"));
    const tables = await fresh.query<{ rls: boolean; anonymous: boolean }>(
      `select relrowsecurity as rls, has_table_privilege('anon',oid,'select') as anonymous from pg_class where relnamespace = 'public'::regnamespace and relkind='r'`,
    );
    expect(tables.rows).toHaveLength(14);
    expect(tables.rows.every((row) => row.rls && !row.anonymous)).toBe(true);
  } finally {
    await fresh.close();
  }
}, 30000);

describe("Supabase migration chain", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await PGlite.create();
    // Supply the identity objects normally provisioned by Supabase Auth.
    await db.exec(authFixture);
    await db.exec(await readFile(baseline, "utf8"));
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
    await db.exec(await readFile(upgrade, "utf8"));
    await db.exec(await readFile(repositoriesMigration, "utf8"));
    await db.exec(`
      insert into auth.identities select id, 'github', id::text from auth.users;
      insert into quality_scores(review_id,category,score) select id,'quality',75 from reviews;
      insert into security_findings(finding_id,rule_id) select id,'example' from review_findings;
      insert into pull_requests(repository_id,number,title,state) select id,1,'Example PR','open' from repositories;
      insert into conversations(owner_id,title) select id,'Example thread' from auth.users;
      insert into conversation_messages(conversation_id,role,body) select id,'user','Example text' from conversations;
      insert into usage_events(owner_id,event_type,units) select id,'example',1 from auth.users;
      insert into audit_logs(owner_id,action) select id,'test' from auth.users;
    `);
  }, 30000);
  afterAll(async () => {
    await db?.close();
  });

  it("limits all three tables to the signed-in owner, including shared GitHub repositories", async () => {
    for (const owner of [alice, bob]) {
      const expected = await db.query(
        `select r.id, v.id as review, f.id as finding from repositories r
        join review_jobs v on v.repository_id = r.id join reviews result on result.job_id = v.id join review_findings f on f.review_id = result.id where r.owner_id = $1`,
        [owner],
      );
      await db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
          owner,
        ]);
        // Independent reads detect child-table leakage even when the parent policy works.
        const actual = await tx.query(
          "select r.id, v.id as review, f.id as finding from repositories r cross join reviews v cross join review_findings f",
        );
        expect(actual.rows).toEqual(expected.rows);
      });
    }
  });

  it("denies anonymous reads and authenticated writes", async () => {
    for (const table of [
      "repositories",
      "review_jobs",
      "reviews",
      "review_findings",
    ]) {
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

  it("imports idempotently, syncs a renamed repository and cannot resurrect a removed record", async () => {
    await db.transaction(async (tx) => {
      await tx.exec("set local role gister_repository_writer");
      await tx.query("select set_config('gister.user_id',$1,true)", [alice]);
      const save = async (id: string | null, name: string, time: string) =>
        (
          await tx.query<{ id: string | null }>(
            "select gister_private.save_repository($1,$2,987,$3,'sample','TypeScript','main',now(),10,2,$4) as id",
            [alice, id, name, time],
          )
        ).rows[0]!.id;
      const id = await save(null, "alice/repo", "2026-12-07T01:00:00Z");
      expect(id).toBeTruthy();
      expect(await save(null, "alice/repo", "2026-12-07T01:00:00Z")).toBe(id);
      expect(await save(id, "alice/renamed", "2026-12-07T02:00:00Z")).toBe(id);
      expect(
        await save(id, "alice/obsolete", "2026-12-07T01:00:00Z"),
      ).toBeNull();
      expect(
        (
          await tx.query(
            "select full_name,visibility,default_branch from repositories where id=$1",
            [id],
          )
        ).rows[0],
      ).toEqual({
        full_name: "alice/renamed",
        visibility: "public",
        default_branch: "main",
      });
      await tx.query("delete from repositories where id=$1", [id]);
      expect(await save(id, "alice/repo", "2026-12-07T03:00:00Z")).toBeNull();
    });
  });

  it("restricts repository metadata and private credentials to the scoped integration writer", async () => {
    await db.transaction(async (tx) => {
      await tx.exec("set local role gister_repository_writer");
      await tx.query("select set_config('gister.user_id',$1,true)", [alice]);
      const result = await tx.query(
        "update repositories set visibility='public',stars=8 where owner_id=$1 returning id",
        [bob],
      );
      expect(result.rows).toHaveLength(0);
      await tx.query(
        "insert into gister_private.github_credentials values($1,$1::uuid::text,'test-ciphertext')",
        [alice],
      );
      await tx.query("select set_config('gister.user_id',$1,true)", [bob]);
      expect(
        (
          await tx.query(
            "select owner_id from gister_private.github_credentials",
          )
        ).rows,
      ).toHaveLength(0);
      await tx.query("select set_config('gister.user_id',$1,true)", [alice]);
      await tx.query("delete from gister_private.github_credentials");
    });
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.exec("select * from gister_private.github_credentials");
      }),
    ).rejects.toThrow(/permission denied/i);
  });

  it("isolates every owner relation and denies cross-user preference updates", async () => {
    const tables = [
      "profiles",
      "github_connections",
      "repositories",
      "review_jobs",
      "reviews",
      "review_findings",
      "quality_scores",
      "security_findings",
      "pull_requests",
      "conversations",
      "conversation_messages",
      "usage_events",
      "user_settings",
      "audit_logs",
    ];
    const visible = async (owner: string) =>
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
          owner,
        ]);
        const ids: string[] = [];
        for (const table of tables) {
          const result = await tx.query<{ id: string }>(
            `select id from public.${table}`,
          );
          expect(result.rows).toHaveLength(1);
          ids.push(result.rows[0]!.id);
        }
        return ids;
      });
    const a = await visible(alice);
    const b = await visible(bob);
    for (const i of tables.keys()) expect(a[i]).not.toEqual(b[i]);
    await db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
        alice,
      ]);
      for (const [table, column, value] of [
        ["profiles", "display_name", "Ada"],
        ["user_settings", "default_severity", "high"],
      ]) {
        const query = `update ${table} set ${column}=$1 where id=$2 returning id`;
        expect((await tx.query(query, [value, bob])).rows).toHaveLength(0);
        expect((await tx.query(query, [value, alice])).rows).toHaveLength(1);
      }
    });
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.exec("update profiles set provider_name='changed'");
      }),
    ).rejects.toThrow(/permission denied/i);
  });

  it("synchronizes fresh Auth accounts, linked identities and provider name changes", async () => {
    await db.transaction(async (tx) => {
      const id = "00000000-0000-4000-8000-000000000010";
      await tx.query("insert into auth.users values ($1,$2)", [
        id,
        { user_name: "octocat" },
      ]);
      await tx.query("insert into auth.identities values ($1,'github','42')", [
        id,
      ]);
      await tx.query("update profiles set display_name='Custom' where id=$1", [
        id,
      ]);
      await tx.query(
        "update auth.users set raw_user_meta_data=$1 where id=$2",
        [{ user_name: "updated" }, id],
      );
      expect(
        (
          await tx.query(
            "select provider_name,display_name from profiles where id=$1",
            [id],
          )
        ).rows,
      ).toEqual([{ provider_name: "updated", display_name: "Custom" }]);
      expect(
        (await tx.query("select id from user_settings where id=$1", [id])).rows,
      ).toHaveLength(1);
      await tx.query("delete from auth.identities where user_id=$1", [id]);
      expect(
        (
          await tx.query(
            "select id from github_connections where owner_id=$1",
            [id],
          )
        ).rows,
      ).toHaveLength(0);
      await tx.query("delete from auth.users where id=$1", [id]);
      expect(
        (await tx.query("select id from profiles where id=$1", [id])).rows,
      ).toHaveLength(0);
    });
  });

  it("rejects duplicate submissions and terminal runs without timestamps", async () => {
    await expect(
      db.query(
        "insert into review_jobs (repository_id, request_key, commit_sha) select id, $1, $2 from repositories limit 1",
        [requestKey, commit],
      ),
    ).rejects.toThrow(/unique constraint/i);
    await expect(
      db.exec("update review_jobs set status = 'completed'"),
    ).rejects.toThrow(/check constraint/i);
  });
});
