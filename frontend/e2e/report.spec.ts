import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { makeGrayPng } from "./helpers";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@example.com";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "FakePass12345";
const PATIENT = { full_name: "E2E Report Patient", age: 52, gender: "male" };
const SCAN_DATE = "2026-01-15";
const PDF_MAGIC = "%PDF";
const PDF_MAGIC_LENGTH = 4;

async function login(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function createRealScan(page: Page): Promise<string> {
  const patient = await page.request.post("/api/patients", { data: PATIENT });
  expect(patient.ok()).toBeTruthy();
  const { id } = (await patient.json()) as { id: string };
  const upload = await page.request.post("/api/scans", {
    multipart: {
      patient_id: id,
      scan_date: SCAN_DATE,
      file: { name: "e2e-scan.png", mimeType: "image/png", buffer: makeGrayPng() },
    },
  });
  expect(upload.ok()).toBeTruthy();
  return ((await upload.json()) as { id: string }).id;
}

test("generate a report for a real scan and download the PDF", async ({ page }) => {
  await login(page);
  const scanId = await createRealScan(page);

  await page.goto(`/scans/${scanId}`);
  await page.getByRole("button", { name: "Generate PDF Report" }).click();
  await expect(page.getByText("Report generated. You can download it from Reports.")).toBeVisible();
  await expect(page.getByText("Something went wrong")).toHaveCount(0);

  await page.goto("/reports");
  await expect(page.getByText("Showing sample data")).toHaveCount(0);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download" }).first().click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  const file = readFileSync(await download.path());
  expect(file.subarray(0, PDF_MAGIC_LENGTH).toString()).toBe(PDF_MAGIC);
});
