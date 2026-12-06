# Gister

Ship better code with intelligent code reviews.

Gister is an AI-powered code review workspace for GitHub repositories. Phase 2 adds a public landing page, an explicitly labeled product example, and a guest workspace with light and dark themes. The preview runs without credentials. GitHub authentication and repository analysis are planned for later phases.

## Local development

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000) for the landing page or visit `/dashboard` for the workspace. The server-side integration settings reserved for later phases are listed in `.env.example`.

## Verification

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Use `npm run format` to apply formatting. Playwright starts and stops its own production server on loopback port 3184. The database tests run the checked-in SQL migration against an in-memory PostgreSQL engine with a small Supabase Auth fixture.

Development rules are in [AGENTS.md](AGENTS.md). See the [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md), and [verification record](docs/PROGRESS.md).
