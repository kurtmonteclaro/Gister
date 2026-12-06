import "server-only";
import postgres from "postgres";
import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import { authConfig } from "@/server/auth/config";
import { getServerSettings } from "@/server/config/env";
import type { PublicRepository } from "./service";
import { GitHubError } from "./service";

let pool: ReturnType<typeof postgres> | undefined;
function database() {
  if (!pool) {
    let url: string;
    try {
      url = getServerSettings("githubStorage").GITHUB_DATABASE_URL;
    } catch {
      throw new GitHubError(
        "Repository storage needs configuration. See the GitHub setup guide.",
      );
    }
    pool = postgres(url, {
      prepare: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 8,
      ssl: { rejectUnauthorized: true },
    });
  }
  return pool;
}
function scoped<T>(
  owner: string,
  operation: (tx: postgres.TransactionSql) => Promise<T>,
) {
  return database().begin(async (tx) => {
    await tx`set local role gister_repository_writer`;
    await tx`select set_config('gister.user_id',${owner},true)`;
    return operation(tx);
  });
}
function encryptionKey() {
  return Buffer.from(
    hkdfSync(
      "sha256",
      authConfig().key,
      "Gister",
      "GitHub OAuth credential v1",
      32,
    ),
  );
}
type Credential = { github_user_id: string; ciphertext: string };
export async function saveCredential(
  owner: string,
  githubId: string,
  token: string,
) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(owner + "/" + githubId));
  const bytes = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const sealed = Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString(
    "base64",
  );
  await scoped(
    owner,
    (
      tx,
    ) => tx`insert into gister_private.github_credentials(owner_id,github_user_id,ciphertext)
    values(${owner},${githubId},${sealed}) on conflict(owner_id) do update set github_user_id=excluded.github_user_id,ciphertext=excluded.ciphertext`,
  );
}
export async function credential(owner: string) {
  const [row] = await scoped(
    owner,
    (tx) =>
      tx<
        Credential[]
      >`select github_user_id,ciphertext from gister_private.github_credentials where owner_id=${owner}`,
  );
  if (!row)
    throw new GitHubError(
      "Connect your GitHub account to browse public repositories.",
    );
  try {
    const blob = Buffer.from(row.ciphertext, "base64");
    const cipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      blob.subarray(0, 12),
    );
    cipher.setAAD(Buffer.from(owner + "/" + row.github_user_id));
    cipher.setAuthTag(blob.subarray(12, 28));
    return {
      ...row,
      token: Buffer.concat([
        cipher.update(blob.subarray(28)),
        cipher.final(),
      ]).toString(),
    };
  } catch {
    throw new GitHubError(
      "Reconnect GitHub to renew your repository credentials.",
    );
  }
}
export async function persist(
  owner: string,
  connection: Credential,
  rows: PublicRepository[],
  started: string,
  localId?: string,
) {
  await scoped(owner, async (tx) => {
    const valid =
      await tx`select owner_id from gister_private.github_credentials where owner_id=${owner} and ciphertext=${connection.ciphertext} for share`;
    if (!valid.length)
      throw new GitHubError(
        "The connection changed. Reopen the repository picker.",
      );
    for (const row of rows) {
      const [saved] =
        await tx`select gister_private.save_repository(${owner},${localId ?? null},${row.id},${row.owner.login + "/" + row.name},${row.description},${row.language},${row.default_branch},${row.updated_at},${row.stargazers_count},${row.forks_count},${started}) as id`;
      if (!saved?.id)
        throw new GitHubError(
          "This repository changed during synchronization. Refresh and try again.",
        );
    }
  });
}
export async function remove(owner: string, id: string) {
  await scoped(
    owner,
    (tx) =>
      tx`delete from public.repositories where owner_id=${owner} and id=${id}`,
  );
}
