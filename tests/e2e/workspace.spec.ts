import { test, expect, type Page } from "@playwright/test";

async function workspaceLink(page: Page, label: string, mobile: boolean) {
  if (mobile)
    await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("navigation", { name: "Workspace", exact: true })
    .getByRole("link", { name: label, exact: true })
    .click();
}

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

test("provides a guest route from the GitHub sign-in entry", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Sign in with GitHub", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "GitHub sign-in" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open preview workspace" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("No reviews yet")).toBeVisible();
});

test("navigates the guest workspace and exposes a keyboard-operable shell", async ({
  page,
  isMobile,
}) => {
  await page.goto("/dashboard");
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
  await page.goto("/dashboard");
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
