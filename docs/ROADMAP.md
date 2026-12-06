# Gister roadmap

Phases 1 and 2 cover the foundation and UI. Later phases describe planned milestones and their acceptance criteria.

| Phase                              | Deliverable                                                                                                     | Acceptance criteria                                                                                                                  |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1 · Foundation                     | Next.js shell, developer tooling, validated settings, preliminary database model, and engineering documentation | A clean checkout builds with blank credentials. Unit, policy, and browser checks pass.                                               |
| 2 · UI/UX and design system        | Public landing page, workspace shell, responsive themes, and shared UI components                               | Guests can navigate by keyboard, change themes, and explore an explicitly labeled dashboard example.                                 |
| 3 · Identity and repository access | Supabase Auth with GitHub OAuth, session handling, and authorized repository connections through Octokit        | A signed-in user can connect a repository they can access. Cross-user reads and writes are denied in a Supabase environment.         |
| 4 · Static analysis                | Durable enqueue, isolated worker, bounded source retrieval, Semgrep, and Gitleaks                               | A review of an immutable commit survives retries, reports progress, redacts secrets, and completes without executing submitted code. |
| 5 · AI review and findings         | Gemini analysis, validated findings, and a read-only Monaco source view                                         | Each finding links to its commit and location. AI output passes schema checks and source disclosure controls.                        |
| 6 · Reporting and operations       | Recharts reporting, operational monitoring, and Vercel deployment with a separate worker                        | Trends derive from authorized review data. Deployment, rollback, worker recovery, and retention have been verified.                  |

Each phase adds its own integration tests, migrations where needed, and an entry in the verification record.
