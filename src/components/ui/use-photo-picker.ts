"use client";

import { useState, type ChangeEvent } from "react";
import { shrinkPhoto } from "@/lib/image-shrink";
import { photoSizeError } from "@/lib/uploads";

/**
 * Checks a picked photo in the browser. A photo over the size limit is made smaller first
 * (big phone photos) and put back in the input; one that is still too big is cleared with a
 * message instead of being sent. A good photo is handed to onPicked (to preview it, or to
 * upload straight away). `busy` is true while a photo is being made smaller.
 */
export function usePhotoPicker(onPicked?: (file: File) => void) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    let file = input.files?.[0];
    setError(null);
    if (!file) return;
    if (photoSizeError(file)) {
      setBusy(true);
      try {
        file = await shrinkPhoto(file);
      } finally {
        setBusy(false);
      }
      const message = photoSizeError(file);
      if (message || !replaceFile(input, file)) {
        setError(message ?? photoSizeError(input.files?.[0]));
        input.value = "";
        return;
      }
    }
    onPicked?.(file);
  };
  return { error, busy, onChange };
}

/** Puts the smaller file in place of the picked one, so the form sends it. False where the browser can't. */
function replaceFile(input: HTMLInputElement, file: File): boolean {
  try {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    return true;
  } catch {
    return false;
  }
}
