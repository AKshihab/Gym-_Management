import { Suspense } from "react";
import { MemberAvatar } from "@/components/admin/member-badges";
import { PasswordForm } from "@/components/admin/profile-forms";
import { ContactForm, PhotoForm } from "@/components/portal/profile-forms";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { portalMember } from "@/lib/data/portal";
import { formatDate } from "@/lib/format";
import { changeMyPassword, updateMyContact, uploadMyPhoto } from "../actions";

export default function PortalProfile() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading text-3xl sm:text-4xl">Profile</h1>
        <p className="mt-1 text-smoke">Your contact details, photo and password.</p>
      </div>
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const session = await requireRole(["member"], "/portal/login");
  const m = await portalMember(session.memberId!);
  return (
    <>
      <Panel className="flex flex-wrap items-center gap-5 p-5">
        <MemberAvatar name={m.full_name} url={m.photoUrl} size={72} />
        <div className="flex-1">
          <p className="text-xl font-bold text-chalk">{m.full_name}</p>
          <p className="text-sm text-smoke">{m.member_code}, member since {formatDate(m.joining_date)}</p>
          <p className="text-sm text-smoke">
            Blood group: <span className="font-semibold text-chalk">{m.blood_group ?? "Not set"}</span>
          </p>
          <p className="mt-1 text-xs text-smoke">To change your name or blood group, ask the front desk.</p>
        </div>
        <PhotoForm action={uploadMyPhoto} hasPhoto={Boolean(m.photo_path)} />
      </Panel>
      <Panel>
        <PanelHeader title="Contact details" />
        <PanelBody><ContactForm action={updateMyContact} values={{ phone: m.phone, address: m.address, emergency_contact_name: m.emergency_contact_name, emergency_contact_phone: m.emergency_contact_phone }} /></PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Password" />
        <PanelBody className="max-w-lg"><PasswordForm action={changeMyPassword} /></PanelBody>
      </Panel>
    </>
  );
}
