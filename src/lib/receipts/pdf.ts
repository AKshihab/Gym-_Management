import { jsPDF } from "jspdf";
import { formatBDTPlain } from "@/lib/format";
import type { ReceiptView } from "./receipt";

/** Built-in PDF fonts are Latin-1 only; replace anything they can't draw. */
const safe = (s: string | null | undefined) =>
  (s ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, "?");

/** An A5 receipt with the same facts as the on-screen one. No developer credit on receipts. */
export function renderReceiptPdf(view: ReceiptView): Uint8Array {
  const doc = new jsPDF({ unit: "mm", format: "a5", compress: false });
  const left = 14;
  const right = 148 - 14;
  let y = 18;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("NATURAL FITNESS GYM", left, y);
  doc.setFontSize(10);
  doc.text("Payment receipt", right, y, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  y += 6;
  for (const line of [view.gym.address, [view.gym.phone, view.gym.email].filter(Boolean).join("   ")]) {
    if (line) {
      doc.text(safe(line), left, y);
      y += 4.2;
    }
  }

  y += 2;
  doc.setDrawColor(200);
  doc.line(left, y, right, y);
  y += 7;

  const row = (label: string, value: string, bold = false) => {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(110);
    doc.text(label, left, y);
    doc.setTextColor(20);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.text(safe(value), right, y, { align: "right" });
    y += 6;
  };

  doc.setFontSize(10);
  row("Transaction ID", view.transactionCode, true);
  row("Date", view.issuedOn);
  row("Member", `${view.memberName} (${view.memberCode})`);
  row("Phone", view.memberPhone);
  row("For", view.description);
  row("Month", view.periodLabel);
  row("Method", view.reference ? `${view.method}, ref ${view.reference}` : view.method);

  y += 1;
  doc.line(left, y, right, y);
  y += 7;
  row("Charge", formatBDTPlain(view.chargeAmount));
  row("Paid before", formatBDTPlain(view.paidBefore));
  row("Paid now", formatBDTPlain(view.amountPaid), true);
  row("Balance due", formatBDTPlain(view.balanceAfter), true);

  y += 1;
  doc.line(left, y, right, y);
  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  if (view.status === "voided") doc.setTextColor(200, 20, 30);
  doc.text(view.statusLabel, left, y);
  doc.setTextColor(20);
  if (view.voidReason) {
    y += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(safe(`Reason: ${view.voidReason}`), left, y, { maxWidth: right - left });
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110);
  doc.text(safe(view.receivedBy ? `Received by ${view.receivedBy}` : "Received at the front desk"), left, 196);
  doc.text("Keep this receipt for your records.", right, 196, { align: "right" });

  return new Uint8Array(doc.output("arraybuffer"));
}
