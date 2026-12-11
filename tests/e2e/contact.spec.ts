import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("a contact message reaches the admin inbox", async ({ page }) => {
  const stamp = `E2E message ${Date.now()}`;
  await page.goto("/contact");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Your name").fill("E2E Visitor");
  await page.getByLabel("Phone").fill("01711223344");
  await page.getByLabel("Message").fill(`${stamp}: what are your opening hours?`);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/^Message sent\./)).toBeVisible();

  await signIn(page, "admin");
  await page.goto("/admin/settings?tab=messages");
  await expect(page.locator("#main")).toContainText(stamp);
});
