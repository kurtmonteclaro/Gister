# Gister architecture

## Phase 4 repository access

The repository catalog uses authenticated Server Components and Server Actions. The GitHub service verifies the token subject against the Auth-linked GitHub ID. A separate repository authorization callback encrypts a credential server-side. Imports and synchronization re-fetch metadata by immutable repository ID, verify public visibility and ownership, and commit the snapshot under a restricted RLS database role. Local removal only affects Supabase. See [GitHub setup](GITHUB_SETUP.md) for credentials, scopes, and operator verification.

## Phase 3 authentication

The landing page and labeled product preview are public. The workspace verifies identity and reads the user's profile. Account actions independently verify the user and constrain queries to that user's ID under RLS.

Next.js Proxy and request-scoped Supabase SSR clients refresh sessions. Proxy forwards refreshed cookies into the request and returns private, no-store responses. The callback exchanges the PKCE code in memory and establishes a separate session using only Supabase access and refresh tokens. GitHub provider credentials are discarded. AES-256-GCM seals HttpOnly cookies with random nonces and cookie-name authentication. Cookies use SameSite=Lax and Secure on HTTPS. The browser client supports anonymous operations. Authenticated mutations run on the server.

The design system uses semantic CSS tokens in `src/app/globals.css`, shared shadcn/ui conventions, local Geist fonts, and Lucide icons. Theme selection follows the system by default and stores explicit preferences in browser storage. A fixed initialization script applies the allowlisted preference before paint. Navigation drawers and confirmations use native modal dialogs. The workspace route group supplies loading and error boundaries.

| Location                              | Responsibility                                                      |
| ------------------------------------- | ------------------------------------------------------------------- |
| `src/app`                             | Route composition, metadata, design tokens, responsive styles       |
| `src/components/ui`                   | Reusable shadcn/ui primitives and variants                          |
| `src/components/workspace`            | Workspace navigation, empty states, and shell presentation          |
| `src/components/marketing`            | Public product preview and its example data                         |
| `src/lib`                             | Runtime-neutral utilities                                           |
| `src/server/config`                   | Typed integration settings and server-only environment access       |
| `supabase/migrations`                 | Ordered PostgreSQL DDL, constraints, grants, and ownership policies |
| `tests/unit`, `tests/db`, `tests/e2e` | Configuration contracts, database behavior, browser navigation      |

## Boundaries for integrations

When an integration is introduced, its App Router handler under `src/app/api` will authenticate the request, validate its payload, and call a feature service. Services under `src/server/services` will own authorization and workflow decisions. Database adapters under `src/server/db` will own queries and transactions. External clients under `src/server/integrations` will own provider-specific request and response mapping. These directories are added with the features that use them.

Supabase Auth brokers GitHub sign-in. Repository access is authorized separately. The Octokit adapter in `src/server/github/service.ts` verifies the linked account and repository owner. The database adapter in `src/server/github/storage.ts` persists credentials and repository metadata in user-scoped transactions.

## Database ownership

| Relations                                           | Ownership and lifecycle                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| profiles, user_settings                             | Auth triggers provision one row per user. Users can edit their own display name and default severity.                                |
| github_connections                                  | Auth identity changes synchronize provider IDs. The table stores metadata only.                                                      |
| repositories, review_jobs, reviews, review_findings | User-owned repository, idempotent queued job, one result per job, and per-review findings. Foreign keys enforce the ownership chain. |
| quality_scores, security_findings, pull_requests    | Scores belong to a review, security rule details to a finding, and pull requests to a repository.                                    |
| conversations, conversation_messages                | Users own threads and their messages inherit access through the thread.                                                              |
| usage_events, audit_logs                            | Account deletion cascades through usage records and clears the owner on retained audit records.                                      |

All 14 relations have RLS and authenticated SELECT policies. Authenticated writes are limited to two account columns. Auth synchronization uses trigger functions in a private schema with an empty search path. The upgrade preserves Phase 1 repository, job, and finding IDs. Maintained database types are in `src/lib/database.types.ts`. See the [setup guide](AUTH_SETUP.md).

## Asynchronous review design

1. A future authenticated service checks the caller's access, resolves a full commit SHA, and records a queued review. An idempotency key lets a retried submission recover its existing review ID.
2. A separately deployed worker will claim a queued record atomically, record its start time, and release the transaction before performing network or analysis work. The queued-row index supports discovery.
3. The worker will retrieve bounded source files for the immutable commit. Semgrep and Gitleaks will use pinned, service-controlled binaries and rules. A later Gemini adapter will receive bounded, redacted inputs.
4. The worker will commit findings and terminal state together. The web request can return the review ID immediately, and the UI can read status under the owner's session.

The worker phase must add leases, attempt ownership, expiry recovery, timeouts, and bounded retries before concurrent processing is enabled. A stale worker must be unable to finalize another attempt. Queue polling, scan execution, and model requests are future work.

## Repository trust boundary

Treat repository text, filenames, links, scanner output, and model output as data. Never execute imported repository code, build scripts, package lifecycle hooks, or project-supplied scanner rules. Bound paths, symlink handling, file sizes, total bytes, and processing time at ingestion. Run analyzers with a read-only input snapshot, restricted network access, isolated temporary storage, and minimal credentials.

Redact secret matches before storage, logs, or model calls. Treat instructions embedded in source as untrusted text. Validate structured model output with Zod and render descriptions as escaped text. Provider keys and OAuth tokens stay inside server-side adapters. The future editor will display source read-only.

## Architectural decisions

| Decision                                                                         | Rationale and consequence                                                                                                                                      |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start with one deployable web application and a distinct future worker boundary. | Keeps Phase 1 lean while allowing long-running scans to scale independently of Vercel request limits.                                                          |
| Model a personal workspace as a Supabase user.                                   | Ownership and RLS stay explicit. Shared organizations would require a membership model and a migration.                                                        |
| Make the review row the durable unit of work.                                    | A unique request key and immutable commit support repeatable submissions. The queue technology can change independently of the browser.                        |
| Validate integration settings lazily on the server.                              | A credential-free build remains possible. A misconfigured integration fails when its adapter is first called.                                                  |
| Introduce SDKs and scanner binaries with their first feature.                    | Phase 1 installs the UI and validation stack. Monaco, Recharts, Octokit, Gemini, Supabase clients, and analyzers are reserved for their implementation phases. |
| Use bundled Geist fonts and locally owned UI primitives.                         | Builds can render the shell without fetching fonts or depending on a component service.                                                                        |

Framework and policy references are available in the [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation), [shadcn/ui manual setup](https://ui.shadcn.com/docs/installation/manual), and [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).
