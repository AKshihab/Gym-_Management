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
