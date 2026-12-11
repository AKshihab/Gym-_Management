import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { QrScanner } from "@/components/admin/qr-scanner";
import { buttonVariants } from "@/components/ui/button";
import { Panel, PanelBody } from "@/components/ui/panel";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";

export default function ScanPage() {
  return (
    <AdminPage
      title="Scan member cards"
      description="Hold the card's QR code inside the frame. The same card is ignored for 5 seconds after a scan."
      actions={
        <Link href="/admin/attendance" className={buttonVariants({ variant: "ghost" })}>
          Back to attendance
        </Link>
      }
    >
      <Suspense fallback={<PanelSkeleton rows={4} />}>
        <Scanner />
      </Suspense>
    </AdminPage>
  );
}

async function Scanner() {
  await requireRole(["admin", "trainer"]);
  return (
    <Panel>
      <PanelBody>
        <QrScanner />
      </PanelBody>
    </Panel>
  );
}
