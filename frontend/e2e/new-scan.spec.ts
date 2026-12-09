import { deflateSync, crc32 } from "node:zlib";
import { expect, test } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@example.com";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "FakePass12345";
const SIZE = 160;
const GRAY_VALUE = 90;

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function grayPng(): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header.set([8, 0, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(SIZE, GRAY_VALUE)]);
  const raw = Buffer.concat(Array.from({ length: SIZE }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("New Scan to Result with the real backend", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/scans/new");
  await page.getByRole("button", { name: "+ New Patient" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#pf-name").fill("E2E Patient");
  await dialog.locator("#pf-age").fill("41");
  await dialog.locator("#pf-gender").selectOption("female");
  await dialog.locator('button[type="submit"]').click();

  await expect(page.getByText("E2E Patient (NC-").first()).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: grayPng(),
  });
  await page.getByLabel("Scan date").fill("2026-01-15");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Analyze" }).click();

  await expect(page).toHaveURL(/\/scans\/[^/]+$/);
  await expect(page.getByText(/AI suggestion|No tumor suspected by AI/).first()).toBeVisible();
  await expect(
    page.getByText("Decision support tool only", { exact: false }).first(),
  ).toBeVisible();
  await expect(page.locator('img[src^="/api/scans/"]').first()).toBeVisible();
});
