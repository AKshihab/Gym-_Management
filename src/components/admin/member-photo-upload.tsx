"use client";

import { useActionState, useRef } from "react";
import { Camera } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { buttonVariants } from "@/components/ui/button";

/** Picking a file uploads it straight away; the bytes are checked on the server. */
export function MemberPhotoUpload({ action, hasPhoto }: { action: (prev: ActionResult, form: FormData) => Promise<ActionResult>; hasPhoto: boolean }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-1.5">
      <label className={buttonVariants({ variant: "outline", size: "sm", className: "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-chalk" })}>
        <Camera aria-hidden />
        {pending ? "Uploading…" : hasPhoto ? "Change photo" : "Add photo"}
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending}
          onChange={() => formRef.current?.requestSubmit()}
        />
      </label>
      {!state.ok ? (
        <p role="alert" className="text-sm text-red-bright">
          {state.error}
        </p>
      ) : state.message ? (
        <p role="status" className="text-sm text-paid">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
