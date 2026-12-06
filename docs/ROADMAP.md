# Gister roadmap

Phases 1 through 4 cover the foundation, UI, authentication, database architecture and public repository integration. Later phases describe planned milestones and their acceptance criteria.

| Phase                                        | Deliverable                                                                                                     | Acceptance criteria                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1 · Foundation                               | Next.js shell, developer tooling, validated settings, preliminary database model, and engineering documentation | A clean checkout builds with blank credentials. Unit, policy, and browser checks pass.                              |
| 2 · UI/UX and design system                  | Public landing page, workspace shell, responsive themes, and shared UI components                               | Guests can navigate by keyboard, change themes, and explore an explicitly labeled dashboard example.                |
| 3 · Database architecture and authentication | Fourteen RLS-protected tables, GitHub OAuth with Supabase SSR, synchronized profiles, account preferences       | Signed-in users access their workspace and can update only their own account.                                       |
| 4 · GitHub repositories                      | Public account connection, discovery, import, synchronization, and local removal                                | Each import verifies the signed-in owner and public repository ID.                                                  |
| 5 · Static analysis                          | Durable enqueue, isolated worker, bounded source retrieval, Semgrep, and Gitleaks                               | Analysis is repeatable and never executes repository code.                                                          |
| 6 · AI review and findings                   | Gemini analysis, validated findings, and a read-only Monaco source view                                         | Each finding links to its commit and location. AI output passes schema checks and source disclosure controls.       |
| 7 · Reporting and operations                 | Recharts reporting, operational monitoring, and Vercel deployment with a separate worker                        | Trends derive from authorized review data. Deployment, rollback, worker recovery, and retention have been verified. |

Each phase adds its own integration tests, migrations where needed, and an entry in the verification record.
