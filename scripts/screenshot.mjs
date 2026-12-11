// Full-page screenshots at desktop and phone widths.
// Usage: node scripts/screenshot.mjs <path> <name> [--as admin|trainer|member] [--base http://localhost:3000]
// Needs: npx playwright install chromium
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args.splice(i, 2)[1];
};
const role = flag("--as");
const base = flag("--base") ?? "http://localhost:3000";
const [target, name] = args;
if (!target || !name) {
  console.error("Usage: node scripts/screenshot.mjs <path> <name> [--as admin|trainer|member]");
  process.exit(1);
}

// Local demo logins from supabase/seed.sql. They do not exist in production.
const LOGINS = {
  admin: ["admin@naturalfitness.test", "NaturalAdmin#2026", "/login"],
  trainer: ["trainer@naturalfitness.test", "NaturalTrainer#2026", "/login"],
  member: ["member@naturalfitness.test", "NaturalMember#2026", "/portal/login"],
};

const outDir = path.resolve(import.meta.dirname, "../.superpowers/shots");
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();

for (const width of [1440, 390]) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  if (role) {
    const login = LOGINS[role];
    if (!login) throw new Error(`Unknown role ${role}`);
    await page.goto(base + login[2]);
    await page.fill("#email", login[0]);
    await page.fill("#password", login[1]);
    await Promise.all([page.waitForURL((u) => !u.pathname.endsWith("/login"), { timeout: 30000 }), page.click("button[type=submit]")]);
  }
  await page.goto(base + target, { waitUntil: "networkidle" });
  // Scroll through once so lazy images load, then return to the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1200);
  const file = path.join(outDir, `${name}-${width}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(file);
  await context.close();
}
await browser.close();
