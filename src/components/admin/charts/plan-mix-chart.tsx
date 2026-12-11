"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** One series, so no legend; each bar carries its count as a direct label. */
export function PlanMixChart({ data }: { data: Array<{ plan: string; members: number }> }) {
  return (
    <div className="w-full" style={{ height: Math.max(120, data.length * 44 + 16) }} role="img" aria-label={data.map((d) => `${d.plan}: ${d.members} members`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 0 }} barCategoryGap={10}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="plan" width={92} tickLine={false} axisLine={false} tick={{ fill: "#d4d4d4", fontSize: 13 }} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{ background: "#0b0b0b", border: "1px solid #3a3a3a", borderRadius: 6, color: "#d4d4d4" }}
            itemStyle={{ color: "#d4d4d4" }}
            labelStyle={{ color: "#ffffff", fontWeight: 600 }}
            formatter={(v) => [`${v} members`, "Active"]}
          />
          <Bar dataKey="members" isAnimationActive={false} fill="#338ced" radius={[0, 4, 4, 0]} maxBarSize={22}>
            <LabelList dataKey="members" position="right" fill="#d4d4d4" fontSize={13} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
