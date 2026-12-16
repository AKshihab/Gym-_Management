import { expect, test, type Page } from "@playwright/test";

/** Computed motion styles of the first element matching `selector`. */
async function anim(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      name: s.animationName,
      duration: s.animationDuration,
      timeline: (s as CSSStyleDeclaration & { animationTimeline?: string }).animationTimeline ?? "",
      transform: s.transform,
      transition: s.transitionProperty,
    };
  });
}

const HERO_IMG = 'section[aria-labelledby="hero-title"] img';

test("the hero photo settles from a slight zoom", async ({ page }) => {
  await page.goto("/");
  expect((await anim(page, HERO_IMG)).name).toBe("settle");
});

test("inner page titles rise on load", async ({ page }) => {
  await page.goto("/about");
  expect((await anim(page, "h1 .rise-line > span")).name).toBe("rise");
});

test("reduced motion makes the hero zoom instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(parseFloat((await anim(page, HERO_IMG)).duration)).toBeLessThan(0.001);
});

const SETTLED = ["none", "matrix(1, 0, 0, 1, 0, 0)"];
const isSettled = async (page: Page, selector: string) => SETTLED.includes((await anim(page, selector)).transform);
const PAGES = ["/", "/about", "/facilities", "/membership", "/trainers", "/programs", "/gallery", "/contact"];

test("section titles and photos follow the scroll", async ({ page }) => {
  await page.goto("/");
  const title = await anim(page, "#about-title > span");
  expect(title.name).toBe("rise");
  expect(title.timeline).toContain("view");
  expect((await anim(page, ".reveal-wipe")).name).toBe("wipe");
});

test("a title in view has fully risen and its mask clips nothing", async ({ page }) => {
  await page.goto("/");
  await page.locator("#why-title").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect.poll(() => isSettled(page, "#why-title > span")).toBe(true);
  const [h2, span] = await Promise.all([page.locator("#why-title").boundingBox(), page.locator("#why-title > span").boundingBox()]);
  expect(span!.y).toBeGreaterThanOrEqual(h2!.y - 1);
  expect(span!.y + span!.height).toBeLessThanOrEqual(h2!.y + h2!.height + 1);
});

test("opening a page scrolled to the bottom leaves everything above settled", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => isSettled(page, "#about-title > span")).toBe(true);
});

test("reduced motion switches the reveals off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect((await anim(page, "#about-title > span")).name).toBe("none");
  expect((await anim(page, ".reveal-wipe")).name).toBe("none");
});

test("print shows every title and photo in full", async ({ page }) => {
  await page.goto("/");
  await page.emulateMedia({ media: "print" });
  expect((await anim(page, "#about-title > span")).name).toBe("none");
  expect((await anim(page, ".reveal-wipe")).name).toBe("none");
});

test("no public page scrolls sideways at phone width @mobile", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(scroll, path).toBeLessThanOrEqual(client);
  }
});

test("no public page scrolls sideways at 360px @mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of PAGES) {
    await page.goto(path);
    const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(scroll, path).toBeLessThanOrEqual(client);
  }
});

test("no public page scrolls sideways between phone and desktop widths", async ({ page }) => {
  for (const width of [640, 700, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scroll, `${path} at ${width}px`).toBeLessThanOrEqual(client);
    }
  }
});

test("no text on the home page is smaller than 12px", async ({ page }) => {
  await page.goto("/");
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("header *, main *, footer *")]
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()))
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12)
      .map((el) => el.textContent),
  );
  expect(small).toEqual([]);
});

test("header links stay readable over the light section", async ({ page }) => {
  await page.goto("/");
  // Contrast of the link colour against the bar blended over the section's #f0f1f2.
  const ratio = await page.evaluate(() => {
    const rgba = (color: string) => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (c: number[]) => {
      const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const bar = rgba(getComputedStyle(document.querySelector("header")!).backgroundColor);
    const alpha = bar[3] / 255;
    const behind = [240, 241, 242].map((v, i) => v * (1 - alpha) + bar[i] * alpha);
    const link = rgba(getComputedStyle(document.querySelector('header nav a[href="/about"]')!).color).slice(0, 3);
    return (luminance(link) + 0.05) / (luminance(behind) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test("red buttons and labels keep readable text, also on hover", async ({ page }) => {
  await page.goto("/");
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  const contrast = (selector: string) =>
    page.locator(selector).first().evaluate((el) => {
      const luminance = (color: string) => {
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const style = getComputedStyle(el);
      const [a, b] = [luminance(style.color), luminance(style.backgroundColor)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    });
  const button = 'header div > div > a[href="/contact"].bg-red:not(dialog *)';
  expect(await contrast(button)).toBeGreaterThanOrEqual(4.5);
  await page.locator(button).hover();
  expect(await contrast(button)).toBeGreaterThanOrEqual(4.5);
  expect(await contrast('section[aria-label="What we stand for"]')).toBeGreaterThanOrEqual(4.5);
});

const STRIP = 'section[aria-label="What we stand for"]';

test("the red strip moves left in a loop without gaps", async ({ page }) => {
  for (const width of [390, 1280, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const left = () => page.locator(`${STRIP} ul`).first().evaluate((el) => el.getBoundingClientRect().left);
    const start = await left();
    await expect.poll(left, { message: `${width}px` }).toBeLessThan(start - 5);
    // At the very end of a pass the second copy must still cover the whole strip.
    const copy = await page.locator(`${STRIP} ul`).evaluateAll((lists) => {
      for (const list of lists) {
        const [run] = list.getAnimations();
        run.pause();
        run.currentTime = Number(run.effect!.getComputedTiming().duration) - 1;
      }
      const { left, right } = lists[1].getBoundingClientRect();
      return { left, right };
    });
    expect(copy.left, `${width}px`).toBeLessThanOrEqual(1);
    expect(copy.right, `${width}px`).toBeGreaterThanOrEqual(width - 20);
  }
});

test("the red strip pauses under the pointer", async ({ page }) => {
  await page.goto("/");
  await page.locator(STRIP).hover();
  const state = await page.locator(`${STRIP} ul`).first().evaluate((el) => getComputedStyle(el).animationPlayState);
  expect(state).toBe("paused");
});

test("with reduced motion the red strip stands still and shows every phrase", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    expect((await anim(page, `${STRIP} ul`)).name).toBe("none");
    await expect(page.locator(`${STRIP} ul`).nth(1)).toBeHidden();
    for (const phrase of ["Move with purpose", "Train with confidence", "Stay natural", "Grow together"]) {
      const box = await page.locator(`${STRIP} ul`).first().getByText(phrase).boundingBox();
      expect(box!.x, phrase).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, phrase).toBeLessThanOrEqual(width);
    }
  }
});

test("the new theme stays on the public site", async ({ page }) => {
  const look = (selector: string) =>
    page.locator(selector).first().evaluate((el) => {
      const s = getComputedStyle(el);
      return { ink: s.getPropertyValue("--color-ink").trim(), font: s.fontFamily };
    });
  await page.goto("/");
  const site = await look("main");
  expect(site.ink).toBe("#090d13");
  expect(site.font).toContain("DM Sans");
  for (const path of ["/login", "/portal/login"]) {
    await page.goto(path);
    const login = await look("main");
    expect(login.ink, path).toBe("#0b0b0b");
    expect(login.font, path).toContain("Archivo");
  }
});

test("the mobile menu slides in from the right and back out @mobile", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await expect(menu).toBeVisible();
  expect((await anim(page, 'dialog[aria-label="Site menu"]')).transition).toContain("translate");
  await expect.poll(async () => Math.round((await menu.boundingBox())!.x)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("with reduced motion the mobile menu opens without sliding @mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open menu" }).click();
  expect((await anim(page, 'dialog[aria-label="Site menu"]')).transition).not.toContain("translate");
});

test("the gallery lightbox fades in", async ({ page }) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Open photo/ }).first().click();
  await expect(page.getByRole("dialog", { name: "Photo viewer" })).toBeVisible();
  expect((await anim(page, 'dialog[aria-label="Photo viewer"]')).transition).toContain("opacity");
});

test("a title below the fold waits lowered until it scrolls into view", async ({ page }) => {
  await page.goto("/");
  const span = page.locator("#programs-title > span");
  const tracksPage = await span.evaluate((el) => {
    const timeline = el.getAnimations()[0]?.timeline as (AnimationTimeline & { source?: Element }) | null | undefined;
    return timeline?.constructor.name === "ViewTimeline" && timeline.source === document.documentElement;
  });
  expect(tracksPage).toBe(true);
  expect(await isSettled(page, "#programs-title > span")).toBe(false);
  await page.locator("#programs-title").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect.poll(() => isSettled(page, "#programs-title > span")).toBe(true);
});
