import { expect, test } from "@playwright/test";
import { serviceClient, signIn } from "./helpers";

/** A JPEG-signed buffer of the given size: enough for the server's byte check. */
function jpeg(bytes: number): Buffer {
  const b = Buffer.alloc(bytes, 0x20);
  b.set([0xff, 0xd8, 0xff, 0xe0], 0);
  return b;
}

test("a normal phone-size photo uploads and an oversize one gets a clear message", async ({ page }) => {
  const { data: member } = await serviceClient().from("members").select("id").eq("member_code", "NFG-0002").single();
  await signIn(page, "admin");
  await page.goto(`/admin/members/${member!.id}`);
  await page.waitForLoadState("networkidle");
  const input = page.locator('#main input[type="file"][name="photo"]').last();

  await input.setInputFiles({ name: "phone.jpg", mimeType: "image/jpeg", buffer: jpeg(3 * 1024 * 1024) });
  await expect(page.getByRole("status").filter({ hasText: "Photo updated." })).toBeVisible({ timeout: 30_000 });

  await input.setInputFiles({ name: "huge.jpg", mimeType: "image/jpeg", buffer: jpeg(6 * 1024 * 1024) });
  await expect(page.getByRole("alert").filter({ hasText: "Photos must be 5 MB or smaller." })).toBeVisible({ timeout: 30_000 });
});
