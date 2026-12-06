import { test, expect } from "@playwright/test";

test("opens the local workspace and follows the review and guide links", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Overview" }),
  ).toHaveAttribute("aria-current", "page");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "View all", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No reviews yet" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Gister overview" }).click();
  await page.getByRole("link", { name: "Open workspace guide" }).click();
  await expect(page).toHaveTitle("Workspace guide · Gister");
  await page.getByRole("link", { name: "View repositories" }).click();
  await expect(
    page.getByRole("heading", { name: "No connected repositories" }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Findings" })
    .click();
  await expect(
    page.getByRole("heading", { name: "No findings yet" }),
  ).toBeVisible();
});
