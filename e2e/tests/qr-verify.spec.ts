import { test, expect, Page } from "@playwright/test";
import { ADMIN, loginAsAdmin } from "./helpers";

test.skip(!ADMIN.email || !ADMIN.password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin tests");

// The public address a batch's QR label opens, read from the admin list
async function verifyAddress(page: Page, batchCode: string): Promise<string> {
  await page.goto("/admin/batches");
  const card = page.locator(".card", { hasText: batchCode }).first();
  const href = await card.getByRole("link", { name: /open verify page/i }).getAttribute("href");
  expect(href).toBeTruthy();
  return href!;
}

test("the QR page shows Genuine and Recalled for the demo batches", async ({ page }) => {
  await loginAsAdmin(page);
  const genuine = await verifyAddress(page, "DEMO-NEEM-01");
  const recalled = await verifyAddress(page, "DEMO-BALM-03");

  // A customer scanning a label is not signed in
  await page.context().clearCookies();
  await page.goto(genuine);
  await expect(page.getByRole("heading", { name: /genuine/i })).toBeVisible();

  await page.goto(recalled);
  await expect(page.getByRole("heading", { name: /recalled/i })).toBeVisible();
});

test("the QR page shows Expired for a batch past its date", async ({ page }) => {
  const code = `E2E-EXPIRED-${Date.now()}`;
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

  await loginAsAdmin(page);
  await page.goto("/admin/batches");
  const form = page.locator('form[action="/admin/batches/save"]').filter({ has: page.locator('input[name="id"][value="0"]') }).first();
  await form.locator('select[name="product_id"]').selectOption({ index: 0 });
  await form.locator('input[name="batch_code"]').fill(code);
  await form.locator('input[name="manufactured_on"]').fill(day(-400));
  await form.locator('input[name="expires_on"]').fill(day(-1));
  await form.locator('input[name="units"]').fill("10");
  await form.getByRole("button", { name: /^save$/i }).click();

  const expired = await verifyAddress(page, code);
  await page.context().clearCookies();
  await page.goto(expired);
  await expect(page.getByRole("heading", { name: /expired/i })).toBeVisible();
});

test("an unknown QR address is reported, not trusted", async ({ page }) => {
  await page.goto("/verify?t=0000000000000000000000000000000");
  await expect(page.getByRole("heading", { name: /genuine|expired|recalled/i })).toHaveCount(0);
  await expect(page.locator(".alert-danger").first()).toBeVisible();
});
