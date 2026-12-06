import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const fixtureKey = (process.env.GISTER_E2E_KEY ??=
  randomBytes(32).toString("hex"));
const baseURL = "http://127.0.0.1:3184";

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: [
    {
      command: "node tests/helpers/auth-service.mjs",
      url: "http://127.0.0.1:3185/health",
      reuseExistingServer: false,
    },
    {
      env: {
        SUPABASE_URL: "http://127.0.0.1:3185",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
        APP_ORIGIN: baseURL,
        SESSION_ENCRYPTION_KEY: fixtureKey,
      },
      command: "npm run start -- --hostname 127.0.0.1 --port 3184",
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
});
