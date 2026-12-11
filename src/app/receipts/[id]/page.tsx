import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { PrintButton } from "@/components/receipt/print-button";
import { ReceiptView } from "@/components/receipt/receipt-view";
import { getSession } from "@/lib/auth/session";
import { getReceipt } from "@/lib/data/admin/payments";

export const metadata: Metadata = { title: "Receipt", robots: { index: false, follow: false } };

export default function ReceiptPage({ params }: PageProps<"/receipts/[id]">) {
  return (
    <main className="min-h-dvh bg-neutral-800 px-3 py-8 print:bg-white print:p-0 sm:py-12">
      <Suspense fallback={<div className="mx-auto h-[640px] w-full max-w-[560px] animate-pulse bg-neutral-700" aria-label="Loading receipt" />}>
        <Receipt params={params} />
      </Suspense>
    </main>
  );
}

async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/portal/login?next=${encodeURIComponent(`/receipts/${id}`)}`);
  const view = await getReceipt(id);
  if (!view) notFound();

  return (
    <>
      <div className="mx-auto mb-4 flex w-full max-w-[560px] justify-end gap-2 print:hidden">
        <a
          href={`/api/receipts/${id}/pdf`}
          className="inline-flex h-10 items-center gap-2 rounded-xs border border-neutral-500 px-4 text-[15px] font-semibold text-white hover:border-white [&_svg]:size-4"
        >
          <Download aria-hidden />
          Download PDF
        </a>
        <PrintButton />
      </div>
      <ReceiptView view={view} />
    </>
  );
}
