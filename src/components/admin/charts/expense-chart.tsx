"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatBDT } from "@/lib/format";

/** Spending per category, largest first. One series: no legend, each bar labelled with its amount. */
export function ExpenseChart({ data }: { data: Array<{ category: string; amount: number }> }) {
  return (
    <div>
      <div className="w-full" style={{ height: Math.max(120, data.length * 44 + 16) }} role="img" aria-label={data.map((d) => `${d.category}: ${formatBDT(d.amount)}`).join(", ")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 84, bottom: 4, left: 0 }} barCategoryGap={10}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="category" width={108} tickLine={false} axisLine={false} tick={{ fill: "#d4d4d4", fontSize: 13 }} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              contentStyle={{ background: "#0b0b0b", border: "1px solid #3a3a3a", borderRadius: 6, color: "#d4d4d4" }}
              itemStyle={{ color: "#d4d4d4" }}
              labelStyle={{ color: "#ffffff", fontWeight: 600 }}
              formatter={(v) => [formatBDT(Number(v)), "Spent"]}
            />
            <Bar dataKey="amount" isAnimationActive={false} fill="#338ced" radius={[0, 4, 4, 0]} maxBarSize={22}>
              <LabelList dataKey="amount" position="right" fill="#d4d4d4" fontSize={13} formatter={(v) => formatBDT(Number(v))} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-smoke hover:text-chalk">Show as table</summary>
        <table className="mt-2 w-full text-left">
          <thead><tr className="text-smoke"><th className="py-1 font-medium">Category</th><th className="py-1 text-right font-medium">Spent</th></tr></thead>
          <tbody>
            {data.map((d) => <tr key={d.category} className="border-t border-iron"><td className="py-1.5 text-ash">{d.category}</td><td className="py-1.5 text-right tabular-nums text-chalk">{formatBDT(d.amount)}</td></tr>)}
          </tbody>
        </table>
      </details>
    </div>
  );
}
