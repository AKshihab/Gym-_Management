"use client";

import { useState, type ChangeEvent } from "react";
import { photoSizeError } from "@/lib/uploads";

/**
 * Checks a picked photo's size in the browser. An oversize file is cleared with a message
 * instead of being sent; a good one is handed to onPicked (to preview it, or to upload straight away).
 */
export function usePhotoPicker(onPicked?: (file: File) => void) {
  const [error, setError] = useState<string | null>(null);
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    const message = photoSizeError(file);
    setError(message);
    if (message) {
      event.currentTarget.value = "";
      return;
    }
    if (file) onPicked?.(file);
  };
  return { error, onChange };
}
