import { getSession } from "@/lib/auth/session";
import { getReceipt } from "@/lib/data/admin/payments";
import { renderReceiptPdf } from "@/lib/receipts/pdf";

export async function GET(_request: Request, ctx: RouteContext<"/api/receipts/[id]/pdf">) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session) return new Response("Sign in to download this receipt.", { status: 401 });

  // RLS hides other people's payments, so "not yours" and "doesn't exist" look the same.
  const view = await getReceipt(id);
  if (!view) return new Response("Receipt not found.", { status: 404 });

  const bytes = renderReceiptPdf(view);
  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="receipt-${view.transactionCode}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
