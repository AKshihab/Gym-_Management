import ExcelJS from "exceljs";
import type { Report } from "./build";

const MONEY_FORMAT = '"৳"#,##0.00';
const DATE_FORMAT = "dd mmm yyyy";

/** One sheet: bold frozen header, real numbers for money and dates, a bold totals row. */
export async function reportToXlsx(report: Report): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Natural Fitness Gym";
  wb.created = new Date();
  const ws = wb.addWorksheet(report.title.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] });

  ws.columns = report.columns.map((c) => ({
    header: c.label,
    key: c.key,
    width: Math.max(12, c.label.length + 4, c.format === "text" ? 18 : 0),
    style: c.format === "money" ? { numFmt: MONEY_FORMAT } : c.format === "date" ? { numFmt: DATE_FORMAT } : {},
  }));
  ws.getRow(1).font = { bold: true };

  for (const row of report.rows) {
    ws.addRow(
      Object.fromEntries(
        report.columns.map((c) => {
          const v = row[c.key];
          if (v === null || v === undefined || v === "") return [c.key, null];
          if (c.format === "money" || c.format === "number") return [c.key, Number(v)];
          if (c.format === "date") return [c.key, new Date(`${String(v).slice(0, 10)}T00:00:00Z`)];
          return [c.key, v];
        }),
      ),
    );
  }

  if (report.totals) {
    const totals = ws.addRow({ [report.columns[0]!.key]: "Total", ...report.totals });
    totals.font = { bold: true };
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
