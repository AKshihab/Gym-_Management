import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/about", "/facilities", "/membership", "/trainers", "/programs", "/gallery", "/contact"];

/** Scrolls to the bottom so lazy images load, then waits for every image to finish. */
async function loadAllImages(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.images].every((img) => img.complete), undefined, { timeout: 20_000 });
}

for (const path of PAGES) {
  test(`${path} renders cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));

    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toHaveCount(1);

    await loadAllImages(page);
    const broken = await page.evaluate(() => [...document.images].filter((img) => img.naturalWidth === 0).map((img) => img.currentSrc || img.src));
    expect(broken, "images that failed to load").toEqual([]);
    expect(errors, "console errors").toEqual([]);
  });
}

test("the footer ends with the developer credit", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer").last();
  const last = footer.locator(":scope > *").last();
  await expect(last).toHaveText("Developed by SafeTechiT");
  const link = last.getByRole("link", { name: "SafeTechiT" });
  await expect(link).toHaveAttribute("href", "https://www.facebook.com/SafeTechiTbd");
  await expect(link).toHaveAttribute("target", "_blank");
});

test("gallery lightbox opens, moves with ArrowRight and closes with Escape", async ({ page }) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Open photo/ }).first().click();
  const viewer = page.getByRole("dialog", { name: "Photo viewer" });
  await expect(viewer).toBeVisible();
  const counter = viewer.getByText(/^\d+ of \d+$/);
  await expect(counter).toHaveText(/^1 of /);
  await page.keyboard.press("ArrowRight");
  await expect(counter).toHaveText(/^2 of /);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

test("mobile menu opens, navigates to Membership and closes @mobile", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Membership" }).click();
  await expect(page).toHaveURL(/\/membership$/);
  await expect(menu).toBeHidden();
});
