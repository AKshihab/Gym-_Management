import { expect, test } from "@playwright/test";
import { serviceClient, signIn } from "./helpers";

// PostgREST returns at most 1000 rows per request; screens must page past it.
const MARK = "e2e-volume";
const money = (s: string) => Number(s.replace(/[^\d.]/g, ""));
const dhakaToday = () => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);

async function insertMany(table: string, rows: object[]) {
  const db = serviceClient();
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from(table).insert(rows.slice(i, i + 500));
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

test.afterAll(async () => {
  const db = serviceClient();
  await db.from("expenses").delete().eq("description", MARK);
  await db.from("attendance").delete().gte("visit_date", "2025-02-01").lt("visit_date", "2025-03-01");
});

test("the overview chart counts every expense this month, past 1000 rows", async ({ page }) => {
  const today = dhakaToday();
  await insertMany("expenses", Array.from({ length: 1100 }, () => ({ category: "other", amount: 1, spent_on: today, description: MARK })));
  const db = serviceClient();
  let expected = 0;
  for (let from = 0; ; from += 1000) {
    const { data } = await db.from("expenses").select("amount").gte("spent_on", `${today.slice(0, 7)}-01`).lte("spent_on", today).order("id").range(from, from + 999);
    expected += (data ?? []).reduce((s, r) => s + Number(r.amount), 0);
    if (!data || data.length < 1000) break;
  }

  await signIn(page, "admin");
  const table = page.locator("#main details").filter({ hasText: "Show as table" }).first();
  await table.locator("summary").click();
  const lastRow = table.locator("tbody tr").last();
  expect(money(await lastRow.locator("td").nth(2).innerText())).toBe(expected);
});

test("the monthly attendance report counts every visit, past 1000 rows", async ({ page }) => {
  const db = serviceClient();
  const { data: m } = await db.from("members").select("id").eq("member_code", "NFG-0003").single();
  await insertMany("attendance", Array.from({ length: 1100 }, (_, i) => {
    const at = new Date(Date.UTC(2025, 1, 10, 2, 0, i));
    return { member_id: m!.id, visit_date: "2025-02-10", check_in_at: at.toISOString(), check_out_at: new Date(at.getTime() + 500).toISOString() };
  }));
  const { count } = await db.from("attendance").select("id", { count: "exact", head: true }).gte("visit_date", "2025-02-01").lt("visit_date", "2025-03-01");

  await signIn(page, "admin");
  await page.goto("/admin/attendance?tab=report&month=2025-02");
  await page.waitForLoadState("networkidle");
  const visits = page.locator("#main").last().getByText("Visits", { exact: true }).locator("..");
  await expect(visits).toContainText(String(count));
});
