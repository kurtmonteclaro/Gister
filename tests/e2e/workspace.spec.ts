import {
  encryptedCookies,
  sessionName,
  type Write,
} from "../../src/server/auth/cookie-store";
import { test, expect, type Page } from "@playwright/test";

async function login(page: Page, path = "/dashboard") {
  await page.goto(path);
  await expect(page).toHaveURL(/\/sign-in\?/);
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page).toHaveURL(path);
}

async function workspaceLink(page: Page, label: string, mobile: boolean) {
  if (mobile)
    await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("navigation", { name: "Workspace", exact: true })
    .getByRole("link", { name: label, exact: true })
    .click();
}

test("filters imported repositories and opens the GitHub connection page", async ({
  page,
}) => {
  await login(page, "/repositories");
  await expect(page.getByText("No repositories on this page")).toBeVisible();
  await page.getByRole("searchbox", { name: "Repository name" }).fill("docs");
  await page.getByRole("textbox", { name: "Language" }).fill("TypeScript");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByText("No matching repositories")).toBeVisible();
  await page
    .getByRole("link", { name: "Connect or import repositories" })
    .click();
  await expect(
    page.getByRole("button", { name: "Authorize GitHub connection" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Authorize GitHub connection" })
    .click();
  await expect(page).toHaveURL("/repositories/connect?notice=connection");
  await expect(
    page.getByText(/Connection failed\. Use the same GitHub account/),
  ).toBeVisible();
  await page.goto("/repositories/connect?page=-1");
  await expect(page.getByText("Invalid repository filters.")).toBeVisible();
});

test("labels the product example and filters its findings", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Ship better code with intelligent code reviews.",
    }),
  ).toBeVisible();
  await expect(page.getByText("Demo data", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Review complete", { exact: true }),
  ).toBeInViewport();
  expect(
    await page
      .locator(".preview-window")
      .evaluate((preview) => preview.scrollWidth <= preview.clientWidth),
  ).toBe(true);
  const table = page.getByRole("table", { name: "Example review findings" });
  await expect(table.getByRole("row")).toHaveCount(4);
  await page
    .getByRole("combobox", { name: "Filter by severity" })
    .selectOption("high");
  await expect(table.getByRole("row")).toHaveCount(2);
  await page
    .getByRole("searchbox", { name: "Search findings" })
    .fill("unmatched");
  await expect(table.getByText("No matching findings")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(table.getByRole("row")).toHaveCount(4);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("protects direct URLs and rejects failed or unsolicited OAuth callbacks", async ({
  page,
}) => {
  for (const route of [
    "/dashboard",
    "/settings",
    "/repositories",
    "/reviews",
    "/security",
    "/assistant",
    "/pull-requests",
    "/guide",
    "/findings",
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL("/sign-in?next=" + encodeURIComponent(route));
  }
  await page.goto("/auth/callback?code=unused");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "could not be completed",
  );
  await page.goto("/auth/callback?error=denied&next=//example.test");
  await expect(page).toHaveURL(/\/sign-in\?error=callback/);
  await page.goto("/sign-in?next=https%3A%2F%2Fexample.test");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("refreshes an expired Supabase session without persisting GitHub credentials", async ({
  page,
  context,
  baseURL,
}) => {
  await login(page);
  const jar = await context.cookies();
  const writes: Write[] = [];
  const adapter = encryptedCookies(
    () => jar,
    (batch) => writes.push(...batch),
    Buffer.from(process.env.GISTER_E2E_KEY!, "hex"),
    false,
  );
  const logical = (await adapter.getAll())?.find((c) => c.name === sessionName);
  expect(logical?.value.startsWith("base64-")).toBe(true);
  const session = JSON.parse(
    Buffer.from(logical!.value.slice(7), "base64url").toString(),
  );
  expect(session.provider_token).toBeUndefined();
  expect(session.provider_refresh_token).toBeUndefined();
  expect(JSON.stringify(session)).not.toContain("github-provider-canary");
  expect(await page.evaluate(() => document.cookie)).not.toContain(sessionName);
  // Advance the stored expiry to exercise SSR refresh using the real fixture-issued refresh token.
  session.expires_at = 1;
  const value =
    "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  await adapter.setAll!([{ name: sessionName, value, options: {} }], {});
  await context.addCookies(
    writes.map((c) => ({
      name: c.name,
      value: c.value,
      url: baseURL!,
      httpOnly: true,
    })),
  );
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Account", exact: true }),
  ).toBeVisible();
  const refreshedJar = await context.cookies();
  const restored = encryptedCookies(
    () => refreshedJar,
    () => {},
    Buffer.from(process.env.GISTER_E2E_KEY!, "hex"),
    false,
  );
  const rotated = (await restored.getAll())?.find(
    (c) => c.name === sessionName,
  );
  expect(
    JSON.parse(Buffer.from(rotated!.value.slice(7), "base64url").toString())
      .refresh_token,
  ).not.toEqual(session.refresh_token);
  await context.addCookies([
    {
      name: sessionName,
      value: "invalid-session",
      url: baseURL!,
      httpOnly: true,
    },
  ]);
  await page.goto("/settings");
  await expect(page).toHaveURL("/sign-in?next=%2Fsettings");
});

test("saves the verified user's settings and signs out", async ({
  page,
  context,
}) => {
  await login(page, "/settings");
  await page.getByLabel("Display name").fill("Ada");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Account preferences saved" }),
  ).toBeVisible();
  await page.getByLabel("Default security severity").selectOption("high");
  await page.getByRole("button", { name: "Save severity" }).click();
  await expect(page).toHaveURL("/settings?saved=severity");
  await page.goto("/security");
  await expect(
    page.getByRole("combobox", { name: "Filter by severity" }),
  ).toHaveValue("high");
  const jar = await context.cookies();
  const session = jar.find((c) => c.name === "gister-session");
  expect(session?.httpOnly).toBe(true);
  expect(JSON.stringify(jar)).not.toContain("github-provider-canary");
  await page
    .getByLabel("User profile", { exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL("/sign-in");
  await page.goto("/settings");
  await expect(page).toHaveURL("/sign-in?next=%2Fsettings");
});

test("navigates the authenticated workspace and exposes a keyboard-operable shell", async ({
  page,
  isMobile,
}) => {
  await login(page);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  if (isMobile) {
    const opener = page.getByRole("button", { name: "Open navigation" });
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("dialog", { name: "Workspace navigation" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  } else {
    const collapse = page.getByRole("button", { name: "Collapse sidebar" });
    await collapse.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "Expand sidebar" }),
    ).toHaveAttribute("aria-expanded", "false");
  }

  const destinations = [
    ["Repositories", "/repositories"],
    ["Code Reviews", "/reviews"],
    ["Security", "/security"],
    ["Pull Requests", "/pull-requests"],
    ["AI Assistant", "/assistant"],
    ["Settings", "/settings"],
  ] as const;
  for (const [label, path] of destinations) {
    await workspaceLink(page, label, isMobile);
    await expect(page).toHaveURL(path);
    await expect(
      page.getByRole("heading", { name: label, exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Breadcrumb" })
        .getByText(label, { exact: true }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }

  await page.goto("/findings");
  await expect(page).toHaveURL("/security");
  await expect(page.getByText("No findings yet")).toBeVisible();
  await expect(
    page.getByText("Set a timeout on the upstream request"),
  ).toHaveCount(0);
});

test("persists the theme and resets it through an accessible confirmation and toast", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await login(page);
  const profile = page
    .getByLabel("User profile", { exact: true })
    .filter({ visible: true });
  await profile.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Preferences" }).click();
  const appearance = page.getByRole("region", { name: "Appearance" });
  await appearance
    .getByRole("combobox", { name: "Color theme" })
    .selectOption("dark");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(
    appearance.getByRole("combobox", { name: "Color theme" }),
  ).toHaveValue("dark");

  const reset = page.getByRole("button", { name: "Reset theme" });
  await reset.click();
  const dialog = page.getByRole("dialog", { name: "Reset appearance?" });
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(reset).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");

  await reset.click();
  await dialog.getByRole("button", { name: "Reset appearance" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Appearance reset to the system theme.",
  );
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Color theme" })).toHaveValue(
    "system",
  );
});
