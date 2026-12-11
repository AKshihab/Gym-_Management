import { getSession } from "@/lib/auth/session";
import { parseReportQuery, reportFileName } from "@/lib/reports/build";
import { loadReport } from "@/lib/reports/load";
import { reportToPdf } from "@/lib/reports/pdf";
import { reportToXlsx } from "@/lib/reports/xlsx";

const json = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });

/** `/api/reports/<finance|payments|dues|members|attendance>?format=pdf|xlsx&period=day|month|year&from=&to=`. Admins only. */
export async function GET(request: Request, ctx: RouteContext<"/api/reports/[type]">) {
  const session = await getSession();
  if (!session) return json(401, "Sign in to download reports.");
  if (session.role !== "admin") return json(403, "Only admins can download reports.");

  const { type } = await ctx.params;
  const query = parseReportQuery(type, new URL(request.url).searchParams);
  if ("error" in query) return json(query.error === "Unknown report." ? 404 : 400, query.error);

  const report = await loadReport(query);
  const body = query.format === "xlsx" ? new Uint8Array(await reportToXlsx(report)) : reportToPdf(report);
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": query.format === "xlsx" ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf",
      "Content-Disposition": `attachment; filename="${reportFileName(query)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
