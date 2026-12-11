import { expect, test } from "@playwright/test";
import { randomPhone, signIn } from "./helpers";

test("partial payment, overpayment refused, then paid in full", async ({ page }) => {
  await signIn(page, "admin");
  const name = `E2E Tester ${Date.now()}`;

  // 1. new member on the 1 Month plan
  await page.goto("/admin/members/new");
  await page.waitForLoadState("networkidle");
  await page.locator("#full_name").fill(name);
  await page.locator("#phone").fill(randomPhone());
  await page.locator("#gender").selectOption("male");
  const plan = page.locator("#plan_id");
  const oneMonth = await plan.locator("option", { hasText: /^1 Month/ }).first().getAttribute("value");
  await plan.selectOption(oneMonth!);
  await page.locator("#main button[type=submit]").click();
  await expect(page).toHaveURL(/\/admin\/members\/[0-9a-f-]{36}$/);
  const memberUrl = page.url();
  const main = page.locator("#main").last();
  await expect(main).toContainText(/NFG-\d{4,}/);
  const code = (await main.innerText()).match(/NFG-\d{4,}/)![0];

  const billing = async () => {
    await page.goto(`${memberUrl}?tab=billing`);
    await page.waitForLoadState("networkidle");
  };
  const pay = async (amount: string) => {
    await page.locator("#main").getByRole("button", { name: "Record payment" }).first().click();
    const dialog = page.locator("dialog[open]");
    await dialog.locator("#rp-amount").fill(amount);
    await dialog.locator("#rp-method").selectOption("cash");
    await dialog.getByRole("button", { name: "Record payment" }).click();
    return dialog;
  };

  // 2. ৳1,000 of ৳1,500
  await billing();
  const first = await pay("1000");
  await expect(first.getByText(/Payment recorded/)).toBeVisible();
  await billing();
  const charges = page.locator("#main table").first();
  await expect(charges.getByText("Partial", { exact: true })).toBeVisible();
  await expect(charges.getByText("৳500").first()).toBeVisible();

  // 3. more than is owed
  const over = await pay("600");
  await expect(over.locator("#rp-amount-error")).toHaveText("That is more than the ৳500 due.");
  await page.keyboard.press("Escape");

  // 4. the rest
  await billing();
  const rest = await pay("500");
  await expect(rest.getByText(/Payment recorded/)).toBeVisible();
  await billing();
  await expect(page.locator("#main table").first().locator("tbody").getByText("Paid", { exact: true })).toBeVisible();

  // 5. two payments, the first still showing ৳500 due
  await page.goto(`/admin/payments?q=${code}&sort=oldest`);
  await page.waitForLoadState("networkidle");
  const rows = page.locator("#main tbody tr");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("৳500");

  // 6. its receipt
  const receipt = await rows.first().getByRole("link", { name: "Receipt" }).getAttribute("href");
  await page.goto(receipt!);
  await expect(page.getByText("Partly paid").first()).toBeVisible();
});
