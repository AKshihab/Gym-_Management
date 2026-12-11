import { expect, test } from "@playwright/test";
import { DEMO, otherMembersPaymentId, serviceClient, signIn } from "./helpers";

test("a trainer can't reach payments", async ({ page }) => {
  await signIn(page, "trainer");
  await expect(page.locator("aside, nav").getByRole("link", { name: "Payments" })).toHaveCount(0);
  await page.goto("/admin/payments");
  await expect(page).toHaveURL(/\/admin$/);
});

test("a member sees only their portal", async ({ page }) => {
  await signIn(page, "member");
  await expect(page.locator("#main")).toContainText("NFG-0001");

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/portal$/);

  const other = await otherMembersPaymentId();
  await page.goto(`/receipts/${other}`);
  await expect(page.getByRole("heading", { name: /page not found/i })).toBeVisible();
  const pdf = await page.request.get(`/api/receipts/${other}/pdf`);
  expect(pdf.status()).toBe(404);
});

test("an inactive trainer cannot sign in", async ({ page }) => {
  const db = serviceClient();
  await db.from("trainers").update({ status: "inactive" }).eq("email", DEMO.trainer.email);
  try {
    await page.goto("/login");
    await page.getByLabel("Email").fill(DEMO.trainer.email);
    await page.getByLabel("Password").fill(DEMO.trainer.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText("This trainer login is switched off. Ask the gym admin.")).toBeVisible();
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  } finally {
    await db.from("trainers").update({ status: "active" }).eq("email", DEMO.trainer.email);
  }
});
