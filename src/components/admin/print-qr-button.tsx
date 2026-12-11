"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Prints just the card, in its own window, so the admin page around it stays off the paper. */
export function PrintQrButton({ svg, code, name }: { svg: string; code: string; name: string }) {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => {
        const w = window.open("", "_blank", "width=420,height=560");
        if (!w) return;
        w.document.write(
          `<!doctype html><title>${escape(code)}</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;margin:0;min-height:100vh}main{text-align:center;border:1px solid #ccc;padding:24px 28px}svg{width:200px;height:200px}h1{font-size:14px;letter-spacing:.04em;margin:0 0 12px}p{margin:10px 0 0;font-size:18px;font-weight:700}small{display:block;margin-top:2px;color:#555}</style><main><h1>NATURAL FITNESS GYM</h1>${svg}<p>${escape(code)}</p><small>${escape(name)}</small></main><script>onload=()=>{print();setTimeout(()=>close(),300)}</script>`,
        );
        w.document.close();
      }}
    >
      <Printer aria-hidden />
      Print card
    </Button>
  );
}
