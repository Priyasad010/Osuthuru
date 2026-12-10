import { expect, Page } from "@playwright/test";

// Demonstration customer from `php bin/seed.php --demo` (see the README)
export const CUSTOMER = { email: "nimali@demo.invalid", password: "DemoPass123!" };

// Administrator: the account made by bin/create_admin.php. Passed in, never stored here.
export const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
};

export async function loginAsCustomer(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(CUSTOMER.email);
  await page.locator("#password").fill(CUSTOMER.password);
  await page.getByRole("button", { name: /^login$/i }).click();
  await expect(page.getByRole("button", { name: /^login$/i })).toHaveCount(0);
}

export async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.getByLabel(/email/i).fill(ADMIN.email);
  await page.locator("#password").fill(ADMIN.password);
  await page.getByRole("button", { name: /sign in as admin/i }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}

// A product page's own "Add to Cart" button (the product must be in stock)
export async function addProductToCart(page: Page, productId: number): Promise<void> {
  await page.goto(`/products/${productId}`);
  await page.getByRole("button", { name: /add to cart/i }).click();
  // The page comes back to the product with a confirmation
  await expect(page.getByText("Added to cart!")).toBeVisible();
}

// Leave the demo customer's cart empty
export async function emptyCart(page: Page): Promise<void> {
  await page.goto("/cart");
  const remove = page.locator('form[action="/cart/remove"] button');
  while ((await remove.count()) > 0) {
    await remove.first().click();
    await page.waitForLoadState("domcontentloaded");
  }
}
