import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");
const theme = css.match(/@theme\s*\{([^}]*)\}/)![1];
const site = css.match(/\n\.site\s*\{([^}]*)\}/)?.[1] ?? "";

it("keeps the dashboard palette at the root", () => {
  expect(theme).toContain("--color-ink: #0b0b0b");
  expect(theme).toContain("--color-coal: #171717");
});

it("scopes the new palette and fonts to the public site", () => {
  expect(site).toContain("--color-ink: #090d13");
  expect(site).toContain("--color-coal: #0d131b");
  expect(site).toMatch(/--font-sans:\s*var\(--font-dm-sans\)/);
  expect(site).toMatch(/--font-display:\s*var\(--font-barlow\)/);
});
