import Form from "next/form";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { EmptyState, Notice, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { todayInDhaka } from "@/lib/domain/membership";
import { formatBDT } from "@/lib/format";
import { displayCell, parseReportQuery, PERIOD_LABEL, REPORT_LABEL, REPORT_TYPES, type ReportType } from "@/lib/reports/build";
import { loadReport } from "@/lib/reports/load";
import { cn } from "@/lib/utils";

const PREVIEW_ROWS = 50;

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <AdminPage title="Reports" description="Preview a report, then download it as a PDF or an Excel sheet.">
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Reports({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(["admin"]);
  const raw = await searchParams;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") sp.set(k, v);
  const type = (REPORT_TYPES as readonly string[]).includes(sp.get("type") ?? "") ? (sp.get("type") as ReportType) : "finance";
  const query = parseReportQuery(type, sp);
  const today = todayInDhaka();
  const values = "error" in query ? { period: sp.get("period") ?? "month", from: sp.get("from") ?? `${today.slice(0, 7)}-01`, to: sp.get("to") ?? today } : query;

  return (
    <>
      <Panel>
        <Form action="/admin/reports" className="flex flex-wrap items-end gap-3 p-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rp-type" className="text-sm font-medium text-ash">Report</label>
            <Select id="rp-type" name="type" defaultValue={type} className="w-52">
              {REPORT_TYPES.map((t) => <option key={t} value={t}>{REPORT_LABEL[t]}</option>)}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rp-period" className="text-sm font-medium text-ash">Group by</label>
            <Select id="rp-period" name="period" defaultValue={values.period} className="w-36" aria-describedby="rp-period-hint">
              {(["day", "month", "year"] as const).map((p) => <option key={p} value={p}>{PERIOD_LABEL[p]}</option>)}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rp-from" className="text-sm font-medium text-ash">From</label>
            <Input id="rp-from" name="from" type="date" defaultValue={values.from} className="w-44" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rp-to" className="text-sm font-medium text-ash">To</label>
            <Input id="rp-to" name="to" type="date" defaultValue={values.to} className="w-44" />
          </div>
          <button type="submit" className={buttonVariants({ variant: "outline" })}>Preview</button>
          <p id="rp-period-hint" className="w-full text-xs text-smoke">Grouping applies to the income and expenses report. The dues report shows who owes money today, whatever the dates.</p>
        </Form>
      </Panel>
      {"error" in query ? <Notice tone="error">{query.error}</Notice> : <Preview query={query} />}
    </>
  );
}

async function Preview({ query }: { query: Exclude<ReturnType<typeof parseReportQuery>, { error: string }> }) {
  const report = await loadReport(query);
  const base = `/api/reports/${query.type}?period=${query.period}&from=${query.from}&to=${query.to}`;
  const shown = report.rows.slice(0, PREVIEW_ROWS);
  const numeric = (f: string) => f === "money" || f === "number";
  return (
    <Panel>
      <PanelHeader
        title={report.title}
        description={`${report.subtitle}. ${report.rows.length === 0 ? "No rows" : report.rows.length > PREVIEW_ROWS ? `First ${PREVIEW_ROWS} of ${report.rows.length} rows` : `${report.rows.length} ${report.rows.length === 1 ? "row" : "rows"}`}`}
        actions={
          <>
            <a href={`${base}&format=pdf`} className={buttonVariants({ size: "sm" })}>Download PDF</a>
            <a href={`${base}&format=xlsx`} className={buttonVariants({ variant: "outline", size: "sm" })}>Download Excel</a>
          </>
        }
      />
      {report.rows.length === 0 ? <EmptyState title="Nothing in this range." body="Pick other dates or another report." /> : (
        <Table>
          <THead>
            <Tr>{report.columns.map((c) => <Th key={c.key} className={cn(numeric(c.format) && "text-right")}>{c.label}</Th>)}</Tr>
          </THead>
          <TBody>
            {shown.map((r, i) => (
              <Tr key={i}>
                {report.columns.map((c) => <Td key={c.key} className={cn("whitespace-nowrap", numeric(c.format) && "text-right tabular-nums")}>{displayCell(r[c.key], c.format, formatBDT)}</Td>)}
              </Tr>
            ))}
            {report.totals ? (
              <Tr className="font-semibold text-chalk">
                {report.columns.map((c, i) => <Td key={c.key} className={cn(numeric(c.format) && "text-right tabular-nums")}>{i === 0 ? "Total" : c.key in report.totals! ? displayCell(report.totals![c.key], c.format, formatBDT) : ""}</Td>)}
              </Tr>
            ) : null}
          </TBody>
        </Table>
      )}
    </Panel>
  );
}
