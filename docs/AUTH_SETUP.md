# Configure Gister authentication

These steps connect a local Gister checkout to a hosted Supabase project. The examples use `http://localhost:3000` for Gister. Use a separate project and GitHub OAuth App per production or development environment.

## Create the Supabase project

1. Open the [Supabase dashboard](https://supabase.com/dashboard), select **New project**, choose your organization, enter a project name and database password, select a region, and create the project. Keep the database password in your password manager for CLI access.
2. Once provisioned, open **Connect** or **Project Settings → API Keys**. Copy the project URL and the publishable key starting with `sb_publishable_`. Enable the Data API for the `public` schema. Gister uses the authenticated user's JWT for database access.
3. Under **Authentication → URL Configuration**, set **Site URL** to the origin of this Gister environment. Add the exact Gister callback URL under **Redirect URLs**. Enable new user signups if this project should accept first-time GitHub users.

| Environment                       | Site URL                     | Additional redirect URL                    |
| --------------------------------- | ---------------------------- | ------------------------------------------ |
| Local Gister with hosted Supabase | `http://localhost:3000`      | `http://localhost:3000/auth/callback`      |
| Production example                | `https://gister.example.com` | `https://gister.example.com/auth/callback` |

## Configure GitHub

1. In Supabase, open **Authentication → Sign In / Providers → GitHub**. Copy the displayed provider callback URL. For a standard hosted project it is `https://PROJECT_REF.supabase.co/auth/v1/callback`.
2. In GitHub, open **Settings → Developer settings → OAuth Apps → New OAuth App**. Set **Application name** to Gister, **Homepage URL** to the Gister site URL above, and **Authorization callback URL** to the Supabase provider callback URL from step 1. Leave device flow disabled and register the application.
3. Copy the GitHub client ID and generate a client secret. Enter both in Supabase's GitHub provider settings, enable the provider, and save. GitHub returns the user to Supabase, then Supabase sends a single-use code to Gister. [Supabase GitHub OAuth guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-github)

## Apply the migrations

From the Gister repository root, run the following with Node.js 24. Replace `PROJECT_REF` with the reference in your Supabase dashboard URL. The commands use the Supabase CLI v2 syntax.

```sh
npx supabase@2 login
npx supabase@2 link --project-ref PROJECT_REF
npx supabase@2 migration list --linked
npx supabase@2 db push --linked --dry-run
npx supabase@2 db push --linked
npx supabase@2 migration list --linked
```

Enter the project's database password if prompted. A fresh project should list `20261206000100`, `20261207000100`, and `20261207000200` after the push. A project with the recorded Phase 1 migration should receive the two subsequent migrations. If a database has manually applied SQL and mismatched migration history, reconcile that history before pushing. The upgrade migrates existing results and backfills profiles, settings, and GitHub identity links in a transaction. [Supabase migration guide](https://supabase.com/docs/guides/local-development/database-migrations)

## Configure the application

Copy `.env.example` to the ignored `.env.local`. Set the four values below from the same environment. In production, set them in your host's secret/environment settings before deployment.

| Variable                   | Value                                                                                                                                                                            |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ORIGIN`               | Exact Gister origin without a trailing slash, such as `http://localhost:3000`. Use HTTPS for hosted sites.                                                                       |
| `SUPABASE_URL`             | The project URL, such as `https://PROJECT_REF.supabase.co`.                                                                                                                      |
| `SUPABASE_PUBLISHABLE_KEY` | The project's `sb_publishable_…` key.                                                                                                                                            |
| `SESSION_ENCRYPTION_KEY`   | A random 32-byte key encoded as 64 hex characters. Keep it stable and identical on all application instances for this environment. Rotation invalidates existing Gister cookies. |

Generate the session key locally with the following command and transfer the result directly to the environment setting.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The GitHub client secret belongs in Supabase's provider configuration. The web application requires no service-role key. Restart Gister after changing configuration.

```sh
npm ci
npm run dev
```

## Verify the hosted flow

Before configuration, the landing page stays available and protected workspace URLs return HTTP 503. Once the four authentication settings are present, anonymous workspace requests redirect to sign-in.

Open `http://localhost:3000/settings` in a private browser window. Continue with GitHub and approve the OAuth prompt. After returning to Settings, verify your account email, save a display name, reload the page, and sign out via the profile menu. Reopening Settings should return to sign-in. Use a second browser profile and GitHub account to verify that each user sees their own profile and preferences.

A callback mismatch at GitHub points to the GitHub OAuth App's authorization callback. A return to the wrong Gister host points to the Supabase redirect allowlist or `APP_ORIGIN`. An account profile load error after successful sign-in warrants checking migration history. Auth, proxy, and callback responses should bypass shared caches. Configure infrastructure logs to redact cookies, authorization headers, and callback query strings.

Repository access also requires the [Phase 4 setup](GITHUB_SETUP.md).
