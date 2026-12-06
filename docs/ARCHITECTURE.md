# Gister architecture

## Phase 2 runtime

Gister is a single Next.js App Router application targeting Node.js 24 on Vercel. The public landing page is at `/` and the empty guest workspace starts at `/dashboard`. The workspace route group shares a layout and keeps the existing repository, review, and guide URLs. `/findings` redirects to `/security`. The GitHub sign-in entry at `/sign-in` directs visitors to the guest workspace during the UI phase.

Page bodies remain server components. Small client boundaries handle navigation, finding filters, appearance controls, dialogs, and notifications. The product preview passes labeled example rows to the same table component used by the Security page. The workspace has no external data source.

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

Supabase Auth will broker GitHub OAuth. Configure the GitHub client ID and secret in the provider settings in Supabase. The application will validate the signed-in user and separately check GitHub repository access before using Octokit. A Supabase user session alone does not establish access to a GitHub repository.

The server environment reader validates settings on first use by each adapter. A user-scoped Supabase adapter receives the project URL and publishable key. A privileged worker receives its own secret key. The Gemini adapter receives only its API key. Validation errors identify configuration fields. The shell can build and render without any provider configured.

## Preliminary data model

```text
auth.users  1 ─── *  repositories  1 ─── *  review_runs  1 ─── *  findings
```

| Relation       | Identity and constraints                                                                                            | Access                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `repositories` | Owner and numeric GitHub repository ID form a unique connection. The display name can change.                       | Authenticated owner may read.     |
| `review_runs`  | A request key is unique per connection. A full commit SHA identifies the snapshot. State and timestamps must agree. | Ownership follows the repository. |
| `findings`     | Each row belongs to one review and records source, severity, title, file path, and optional line range.             | Ownership follows the review.     |

The migration enables RLS on all three tables. Anonymous users have no table grants. Authenticated users receive SELECT. The service role can write and bypasses RLS, so future privileged handlers must check ownership before each operation. Cascading deletes remove descendants of a deleted connection or account. The schema stores metadata only. Secret values, OAuth tokens, raw sources, diffs, and model transcripts have no storage fields here.

The local database suite creates Supabase-compatible roles and an `auth.uid()` fixture, applies the migration, and checks isolation between two owners who connected the same GitHub repository. A full Supabase environment will be exercised in the identity phase.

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
