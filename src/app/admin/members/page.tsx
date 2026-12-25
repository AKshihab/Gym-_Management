import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { AccountStatusBadge, MemberAvatar, MembershipBadge } from "@/components/admin/member-badges";
import { MemberFilters } from "@/components/admin/member-filters";
import { Pagination } from "@/components/admin/pagination";
import { buttonVariants } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { getSession, requireRole } from "@/lib/auth/session";
import { parseListParams, parseMemberFilter, type SearchParams } from "@/lib/data/admin/list-params";
import { getMemberFormOptions, listMembers, MEMBER_SORT_LABEL, MEMBER_SORTS } from "@/lib/data/admin/members";
import { memberPhotoUrls } from "@/lib/data/member-photo";
import { formatBDT, formatDate } from "@/lib/format";

export default function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  return (
    <AdminPage
      title="Members"
      description="Search by name, email, phone or member ID. Part of it is enough. Archived members stay out of the list until you ask for them."
      actions={
        <Suspense fallback={null}>
          <AddMemberLink />
        </Suspense>
      }
    >
      <Suspense fallback={<PanelSkeleton rows={10} />}>
        <MembersList searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function AddMemberLink() {
  const session = await getSession();
  if (session?.role !== "admin") return null;
  return (
    <Link href="/admin/members/new" className={buttonVariants()}>
      <Plus aria-hidden />
      Add member
    </Link>
  );
}

async function MembersList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["admin", "trainer"]);
  const sp = await searchParams;
  const params = parseListParams(sp, { sorts: MEMBER_SORTS, defaultSort: "newest" });
  const filter = parseMemberFilter(sp);
  const [{ rows, total }, options] = await Promise.all([listMembers(params, filter), getMemberFormOptions()]);
  const photos = await memberPhotoUrls(rows.map((r) => r.photo_path));
  const filtered = Boolean(params.q || filter.status !== "all" || filter.gender || filter.planId || filter.trainerId);

  return (
    <>
      <MemberFilters
        current={{ q: params.q, status: filter.status, gender: filter.gender, plan: filter.planId, trainer: filter.trainerId, sort: params.sort }}
        plans={options.plans}
        trainers={options.trainers}
        sorts={MEMBER_SORTS.map((s) => ({ value: s, label: MEMBER_SORT_LABEL[s] }))}
      />
      <Panel>
        {rows.length === 0 ? (
          filtered ? (
            <EmptyState
              title="No members match."
              body="Try fewer filters, or search by the member ID printed on their card."
              action={
                <Link href="/admin/members" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Clear filters
                </Link>
              }
            />
          ) : (
            <EmptyState title="No members yet." body="Add the first member and their plan from the Add member button." />
          )
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-12">
                  <span className="sr-only">Photo</span>
                </Th>
                <Th>Member ID</Th>
                <Th>Name</Th>
                <Th>Phone</Th>
                <Th>Plan</Th>
                <Th>Expiry</Th>
                <Th className="text-right">Due</Th>
                <Th>Account</Th>
              </Tr>
            </THead>
            <TBody>
              {rows.map((m) => {
                const due = Number(m.total_due ?? 0);
                return (
                  <Tr key={m.id}>
                    <Td>
                      <MemberAvatar name={m.full_name ?? ""} url={m.photo_path ? photos[m.photo_path] : null} />
                    </Td>
                    <Td className="whitespace-nowrap text-ash">{m.member_code}</Td>
                    <Td>
                      <Link href={`/admin/members/${m.id}`} className="font-semibold text-chalk hover:underline">
                        {m.full_name}
                      </Link>
                    </Td>
                    <Td className="text-ash">{m.phone}</Td>
                    <Td className="text-ash">{m.current_plan_name ?? "None"}</Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-ash">{m.membership_end ? formatDate(m.membership_end) : ""}</span>
                        <MembershipBadge state={m.membership_state} />
                      </div>
                    </Td>
                    <Td className={due > 0 ? "text-right font-semibold text-red-bright" : "text-right text-smoke"}>{formatBDT(due)}</Td>
                    <Td>
                      <AccountStatusBadge status={m.status} archived={Boolean(m.archived_at)} />
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
        <Pagination
          page={params.page}
          pageSize={params.pageSize}
          total={total}
          basePath="/admin/members"
          params={{ q: params.q || undefined, status: filter.status === "all" ? undefined : filter.status, gender: filter.gender, plan: filter.planId, trainer: filter.trainerId, sort: params.sort === "newest" ? undefined : params.sort }}
        />
      </Panel>
    </>
  );
}
