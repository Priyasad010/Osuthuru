import { test, expect } from "@playwright/test";
import { addProductToCart, emptyCart, loginAsCustomer } from "./helpers";

// Product 1 (a neem oil) carries the published SAMPLE "avoid when pregnant" entry from the demo data.
const PRODUCT_WITH_AVOID_ENTRY = 1;

test("an 'avoid' warning is shown before payment and must be acknowledged", async ({ page }) => {
  await loginAsCustomer(page);
  await emptyCart(page);
  await addProductToCart(page, PRODUCT_WITH_AVOID_ENTRY);

  await page.goto("/checkout");
  const panel = page.locator("#safety");
  await expect(panel).toBeVisible();

  // Tick the answer and check
  await panel.locator('input[value="pregnant"]').check();
  await panel.getByRole("button", { name: /^check$/i }).click();

  // The warning appears, above the button that pays
  const warning = page.locator("#safetyResults .alert-danger").first();
  await expect(warning).toBeVisible();
  const placeOrder = page.getByRole("button", { name: /place order/i });
  const warningBox = await warning.boundingBox();
  const payBox = await placeOrder.boundingBox();
  expect(warningBox!.y).toBeLessThan(payBox!.y);

  // The order cannot be placed until the warning is acknowledged
  const acknowledge = page.locator("#safety_ack");
  await expect(acknowledge).toBeVisible();
  await expect(acknowledge).toHaveAttribute("required", "");
  await page.locator("#shipping_name").fill("Nimali Perera");
  await page.locator("#district").selectOption("Colombo");
  await placeOrder.click();
  await expect(page).toHaveURL(/\/checkout/);

  // Clean up: forget the answers and empty the cart
  await panel.getByRole("button", { name: /clear/i }).click();
  await emptyCart(page);
});

test("no warning blocks checkout when the checker was not used", async ({ page }) => {
  await loginAsCustomer(page);
  await emptyCart(page);
  await addProductToCart(page, PRODUCT_WITH_AVOID_ENTRY);

  await page.goto("/checkout");
  await expect(page.locator("#safety_ack")).toHaveCount(0);

  await emptyCart(page);
});
