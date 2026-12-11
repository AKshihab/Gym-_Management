import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { buildFinanceReport } from "./build";
import { FINANCE_FIXTURE, FIXTURE_RANGE } from "./fixture";
import { reportToXlsx } from "./xlsx";

describe("reportToXlsx", () => {
  it("writes labelled columns and real numbers with a taka format", async () => {
    const buffer = await reportToXlsx(buildFinanceReport(FINANCE_FIXTURE, "month", FIXTURE_RANGE));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    const ws = wb.worksheets[0]!;
    const header = ws.getRow(1).values as unknown[];
    expect(header.slice(1)).toEqual(["Period", "Membership income", "Joining fees", "Other income", "Total income", "Expenses", "Net"]);
    expect(ws.getRow(1).font?.bold).toBe(true);
    const money = ws.getRow(2).getCell(2);
    expect(money.value).toBe(1500);
    expect(money.numFmt).toContain("৳");
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    const last = ws.getRow(ws.rowCount);
    expect(last.getCell(1).value).toBe("Total");
    expect(last.font?.bold).toBe(true);
  });
});
