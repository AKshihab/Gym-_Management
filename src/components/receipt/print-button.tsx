"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 items-center gap-2 rounded-xs bg-neutral-900 px-4 text-[15px] font-semibold text-white hover:bg-neutral-700 [&_svg]:size-4"
    >
      <Printer aria-hidden />
      Print
    </button>
  );
}
