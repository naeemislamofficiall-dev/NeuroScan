import { expect, test } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@example.com";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "FakePass12345";
const ROUTES = [
  "/dashboard",
  "/patients",
  "/scans/new",
  "/reports",
  "/admin/users",
  "/admin/audit",
  "/profile",
];

test("every page renders for an admin", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator("main h1").first()).toBeVisible();
  }
});
