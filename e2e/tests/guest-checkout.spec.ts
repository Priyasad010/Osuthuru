import { test, expect } from "@playwright/test";
import { loginAsCustomer } from "./helpers";

test("guest fills a cart, signs in at checkout and places a cash on delivery order", async ({ page }) => {
  // A visitor can shop without an account
  await page.goto("/products");
  await page.getByRole("button", { name: /add to cart/i }).first().click();
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: /checkout/i }).first()).toBeVisible();

  // Checkout asks them to sign in first; the cart is kept
  await page.getByRole("link", { name: /checkout/i }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel(/email/i).fill("nimali@demo.invalid");
  await page.locator("#password").fill("DemoPass123!");
  await page.getByRole("button", { name: /^login$/i }).click();
  await expect(page).toHaveURL(/\/checkout/);

  await page.locator("#shipping_name").fill("Nimali Perera");
  await page.locator("#shipping_phone").fill("0771234567");
  await page.locator("#district").selectOption("Colombo");
  await page.locator("#shipping_address").fill("12 Temple Road, Colombo");
  await expect(page.locator("#pm_cod")).toBeChecked();
  await page.getByRole("button", { name: /place order/i }).click();

  // Order confirmation
  await expect(page).toHaveURL(/\/orders\/\d+\?placed=cod/);
  await expect(page.getByRole("heading", { name: /order #\d+/i })).toBeVisible();
  await expect(page.getByText(/cash on delivery/i).first()).toBeVisible();
});

test("a signed-in customer reaches the order list", async ({ page }) => {
  await loginAsCustomer(page);
  await page.goto("/orders");
  await expect(page.getByRole("heading", { name: /my orders/i })).toBeVisible();
  await expect(page.locator('a[href^="/orders/"]').first()).toBeVisible();
});
