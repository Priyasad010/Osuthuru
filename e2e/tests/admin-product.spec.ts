import { test, expect } from "@playwright/test";
import { ADMIN, loginAsAdmin } from "./helpers";

test.skip(!ADMIN.email || !ADMIN.password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin tests");

test("administrator signs in and creates a product", async ({ page }) => {
  const name = `E2E product ${Date.now()}`;
  await loginAsAdmin(page);

  await page.goto("/admin/products");
  // The "New product" card keeps its form folded away
  const card = page.locator(".card", { hasText: /new product/i }).first();
  await card.getByText(/^add$/i).first().click();
  await card.locator('input[name="product_name"]').fill(name);
  await card.locator('select[name="category_id"]').selectOption({ index: 1 });
  await card.locator('input[name="price"]').fill("123.45");
  await card.locator('input[name="quantity"]').fill("5");
  await card.getByRole("button", { name: /^add$/i }).click();

  await expect(page.getByText(name).first()).toBeVisible();

  // Clean up: the product has no orders, so it can be removed again
  const created = page.locator(".card", { hasText: name }).first();
  await created.getByText(/edit/i).first().click();
  page.once("dialog", (dialog) => dialog.accept());
  await created.getByRole("button", { name: /remove/i }).click();
  await expect(page.getByText(name)).toHaveCount(0);
});

test("a customer cannot open the admin area", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin\/login/);
});
