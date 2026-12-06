# Public repository integration

Complete [authentication setup](AUTH_SETUP.md) first. Sign-in and repository authorization have separate callbacks. Phase 4 supports public repositories owned by the user's linked GitHub account. Organization and private repository access are future work.

## Deploy the database changes

From the linked checkout, run `npx supabase@2 db push --linked --dry-run`, inspect the plan, then run `npx supabase@2 db push --linked`. Confirm `20261207000200` in `npx supabase@2 migration list --linked`. Existing imported IDs and review history are preserved. Previously recorded repositories can be synchronized to populate the new metadata columns.

The migration creates the non-login role `gister_repository_writer`. Create a dedicated login once in the project's SQL editor using a newly generated database password, and grant it membership:

```sql
create role gister_repository_login login noinherit nosuperuser nocreatedb nocreaterole nobypassrls
  password 'REPLACE_WITH_A_RANDOM_DATABASE_PASSWORD';
grant gister_repository_writer to gister_repository_login;
```

The login is separate from the Supabase API roles. Do not grant this role to authenticated, anon, or authenticator. The application assumes the writer role only in a transaction scoped to the verified user's UUID. Credential rows have RLS and live in a private schema. Metadata reads and the ownership check before sync or removal run with the user's normal Supabase session.

## Configure the server and OAuth provider

1. In Supabase **Connect**, copy the transaction-pooler URI for this project. Replace the username with `gister_repository_login.PROJECT_REF` and the password with the URL-encoded password from the previous step. Keep the displayed region, host, port and database. For a direct connection, use the username `gister_repository_login`.
2. Add the resulting URI as the server environment variable `GITHUB_DATABASE_URL` in Vercel Production or the local ignored `.env.local`. The driver uses verified TLS and disables prepared statements for transaction pooling. If your database endpoint uses a private CA, install the project's CA in the server trust store. The web browser receives neither this URI nor a GitHub token.
3. Under **Supabase → Authentication → URL Configuration → Redirect URLs**, add the exact `APP_ORIGIN/auth/github/callback` alongside the sign-in callback. For local Gister this is `http://localhost:3000/auth/github/callback`. The GitHub OAuth App still points to the provider callback displayed by Supabase.
4. Restart or redeploy. Open **Repositories → Connect or import repositories → Authorize GitHub connection** and complete authorization as the same GitHub user. The app requests identity scopes and uses only GET requests to GitHub. The server encrypts the provider access token using an AES-GCM key derived from the session encryption key, bound to the Gister and GitHub user IDs. Ordinary sign-in continues to discard provider credentials. Rotating the session key requires a fresh connection.

## Verify the hosted flow

Use an account with at least one owned public repository. Search by name or language, select a repository, and confirm import. Check its GitHub link, metadata, synchronization time, and the overview count. Change its description on GitHub and use **Sync** to verify the new value. **Remove** deletes the Gister record and dependent local review history. Check the original repository on GitHub afterward.

GitHub results use 20 items per page. Searches are constrained to the verified owner and public visibility. GitHub limits search results to 1,000 matches. Narrow the filters to search beyond that window. Expired or revoked credentials require authorization again. Rate-limit errors show the retry interval when GitHub supplies one.

The service checks stable account and repository IDs before retrieving branches, git trees, and files. Source reads use the public API without a bearer token, with a separate anonymous rate limit. File retrieval resolves regular blobs from a commit, rejects symlinks and submodules, and limits UTF-8 files to 256 KiB. No repository code is executed. The credential store is separate from the Octokit adapter so a later GitHub App can supply an installation credential and its own installation-based authorization policy.

[GitHub repository API](https://docs.github.com/en/rest/repos/repos) · [Git trees](https://docs.github.com/en/rest/git/trees) · [Rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
