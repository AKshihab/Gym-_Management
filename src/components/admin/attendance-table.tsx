import Link from "next/link";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import type { VisitRow } from "@/lib/data/admin/attendance";
import { visitDuration } from "@/lib/domain/attendance";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function AttendanceTable({ rows, showDate = false }: { rows: VisitRow[]; showDate?: boolean }) {
  return (
    <Table>
      <THead>
        <Tr>
          <Th>Member</Th>
          {showDate ? <Th>Date</Th> : null}
          <Th>In</Th>
          <Th>Out</Th>
          <Th>Time inside</Th>
          <Th>How</Th>
        </Tr>
      </THead>
      <TBody>
        {rows.map((v) => {
          const duration = visitDuration(v.check_in_at, v.check_out_at, v.auto_closed);
          return (
            <Tr key={v.id}>
              <Td>
                <Link href={`/admin/members/${v.member_id}?tab=attendance`} className="font-semibold text-chalk hover:underline">
                  {v.full_name}
                </Link>
                <span className="block text-xs text-smoke">{v.member_code}</span>
              </Td>
              {showDate ? <Td className="whitespace-nowrap">{formatDate(v.visit_date)}</Td> : null}
              <Td className="whitespace-nowrap">{formatTime(v.check_in_at)}</Td>
              <Td className="whitespace-nowrap text-ash">{v.check_out_at && !v.auto_closed ? formatTime(v.check_out_at) : ""}</Td>
              <Td className={cn("whitespace-nowrap", duration === "Inside now" ? "font-semibold text-paid" : duration === "No check-out" ? "text-smoke" : "text-ash")}>{duration}</Td>
              <Td className="text-smoke">{v.method === "qr" ? "QR scan" : "Front desk"}</Td>
            </Tr>
          );
        })}
      </TBody>
    </Table>
  );
}
