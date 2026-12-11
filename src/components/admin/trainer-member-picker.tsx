"use client";

import { useActionState, useTransition } from "react";
import { addMemberToTrainer, assignMemberTrainer } from "@/app/admin/trainers/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { INITIAL_RESULT } from "@/lib/actions";
import { keepValues } from "@/components/ui/keep-values";

export function AddTrainerMember({ trainerId, options }: { trainerId: string; options: Array<{ id: string; full_name: string; member_code: string }> }) {
  const [state, formAction, pending] = useActionState(addMemberToTrainer.bind(null, trainerId), INITIAL_RESULT);
  return (
    <form action={formAction} {...keepValues(formAction)} className="flex flex-wrap items-center gap-2">
      <label htmlFor="tm-add" className="sr-only">Member without a trainer</label>
      <Select id="tm-add" name="member_id" defaultValue="" className="h-8 w-64 text-sm">
        <option value="" disabled>{options.length ? "Choose a member" : "Everyone has a trainer"}</option>
        {options.map((m) => <option key={m.id} value={m.id}>{m.full_name} ({m.member_code})</option>)}
      </Select>
      <Button type="submit" size="sm" variant="outline" disabled={pending || options.length === 0}>{pending ? "Adding…" : "Add member"}</Button>
      {!state.ok ? <span role="alert" className="text-sm text-red-bright">{state.error}</span> : null}
    </form>
  );
}

export function RemoveTrainerMember({ memberId, name }: { memberId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(async () => { await assignMemberTrainer(memberId, null); })} aria-label={`Remove ${name} from this trainer`}>
      {pending ? "Removing…" : "Remove"}
    </Button>
  );
}
