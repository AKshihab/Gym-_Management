/** The line under the greeting on the portal home: member ID and blood group. */
export function MemberIdLine({ code, bloodGroup }: { code: string; bloodGroup: string | null }) {
  return (
    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-smoke">
      <span>Member ID {code}</span>
      <span>
        Blood group <span className="font-semibold text-chalk">{bloodGroup ?? "Not set"}</span>
      </span>
    </p>
  );
}
