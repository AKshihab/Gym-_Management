import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { formatBDTPlain, formatDateTime } from "@/lib/format";
import { displayCell, type Report } from "./build";

/** Built-in PDF fonts are Latin-1 only; replace anything they can't draw. */
const safe = (s: string) =>
  s
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, "?");

/** A4 landscape table with the gym name, the report title and range, and a totals row. */
export function reportToPdf(report: Report): Uint8Array {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape", compress: false });
  const width = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("NATURAL FITNESS GYM", 14, 16);
  doc.setFontSize(12);
  doc.text(safe(report.title), width - 14, 16, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(safe(report.subtitle), width - 14, 22, { align: "right" });
  doc.text(safe(`Generated ${formatDateTime(new Date().toISOString())}`), 14, 22);

  const right = Object.fromEntries(
    report.columns.flatMap((c, i) => (c.format === "money" || c.format === "number" ? [[i, { halign: "right" as const }]] : [])),
  );
  const cell = (format: Report["columns"][number]["format"], value: Report["rows"][number][string] | undefined) =>
    safe(displayCell(value, format, formatBDTPlain));

  autoTable(doc, {
    startY: 28,
    head: [report.columns.map((c) => safe(c.label))],
    body: report.rows.length
      ? report.rows.map((r) => report.columns.map((c) => cell(c.format, r[c.key])))
      : [[{ content: "No records in this range.", colSpan: report.columns.length }]],
    foot: report.totals
      ? [report.columns.map((c, i) => (i === 0 ? "Total" : c.key in report.totals! ? cell(c.format, report.totals![c.key]) : ""))]
      : undefined,
    showFoot: "lastPage",
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 1.8, lineColor: 210, textColor: 30 },
    headStyles: { fillColor: [20, 20, 20], textColor: 255, fontStyle: "bold" },
    footStyles: { fillColor: [235, 235, 235], textColor: 20, fontStyle: "bold" },
    columnStyles: right,
    margin: { left: 14, right: 14 },
    didDrawPage: () => {
      const page = doc.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(`Page ${page}`, width - 14, doc.internal.pageSize.getHeight() - 8, { align: "right" });
      doc.setTextColor(0);
    },
  });

  return new Uint8Array(doc.output("arraybuffer"));
}
