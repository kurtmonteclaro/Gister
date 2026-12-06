# Gister development rules

Gister reviews GitHub source code as untrusted data. Start with the architecture, roadmap, and latest verification record in `docs/`. Implement only the requested phase.

## Working locally

- Use Node.js 24 and npm. Install from the lockfile with `npm ci`. Commit dependency changes together with `package-lock.json`.
- Start the shell with `npm run dev`. Phase 1 requires no credentials. Keep developer overrides in the ignored `.env.local` file.
- Keep TypeScript strict. Validate inputs at trust boundaries with Zod. Avoid explicit `any` and include context in errors without logging credentials, source files, or raw external payloads.
- Keep pages and layouts server-rendered by default. Isolate browser state and navigation hooks in client components. Reuse the UI primitives in `src/components/ui` and the tokens in `src/app/globals.css`.

## Boundaries

- Keep business decisions in feature services, transport details in route handlers, and queries in server-side database adapters. Introduce each module with its first caller. Server components can call server services directly.
- Read integration settings through `src/server/config/env.ts`. Mark modules handling secrets with `server-only`. Keep secret values out of public environment variables, client props, URLs, traces, and model inputs.
- Keep migrations ordered and transactional in `supabase/migrations`. Add migrations for deployed schema changes. Include RLS coverage for new tenant-owned tables and test access as different users.
- Treat repository files, paths, comments, configuration, and model output as untrusted. Never install dependencies from, import, build, test, or execute a submitted repository. Gister's own test commands apply to this application checkout.
- Use service-controlled scanner rules and redact secret matches before persistence, logging, or AI use. Keep analysis in bounded background jobs. Check access before admitting a job or using a privileged database credential.

## Verification

Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`. For browser coverage, install Chromium with `npx playwright install chromium` and then run `npm run test:e2e` against the production build. Update `docs/PROGRESS.md` with the results and any outstanding work.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
