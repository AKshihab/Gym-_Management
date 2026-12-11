"use client";

import { useState, type ChangeEvent } from "react";
import { photoSizeError } from "@/lib/uploads";

/**
 * Checks a picked photo's size in the browser. An oversize file is cleared with a message
 * instead of being sent; a good one calls onPicked (for inputs that upload straight away).
 */
export function usePhotoPicker(onPicked?: () => void) {
  const [error, setError] = useState<string | null>(null);
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const message = photoSizeError(event.currentTarget.files?.[0]);
    setError(message);
    if (message) {
      event.currentTarget.value = "";
      return;
    }
    onPicked?.();
  };
  return { error, onChange };
}
