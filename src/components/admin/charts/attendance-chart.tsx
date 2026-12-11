"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** Distinct members per day for one month. One series: no legend. */
export function AttendanceChart({ data }: { data: Array<{ date: string; count: number }> }) {
  const rows = data.map((d) => ({ day: Number(d.date.slice(8, 10)), count: d.count }));
  return (
    <div className="h-64 w-full" role="img" aria-label={`Visitors per day: ${data.filter((d) => d.count > 0).map((d) => `${Number(d.date.slice(8, 10))}: ${d.count}`).join(", ") || "none"}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="#262626" />
          <XAxis dataKey="day" tickLine={false} axisLine={{ stroke: "#3a3a3a" }} tick={{ fill: "#8c8c8c", fontSize: 12 }} interval="preserveStartEnd" minTickGap={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#8c8c8c", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{ background: "#0b0b0b", border: "1px solid #3a3a3a", borderRadius: 6, color: "#d4d4d4" }}
            labelStyle={{ color: "#ffffff", fontWeight: 600 }}
            labelFormatter={(d) => `Day ${d}`}
            formatter={(v) => [`${v} members`, "Visited"]}
          />
          <Bar dataKey="count" isAnimationActive={false} fill="#338ced" radius={[4, 4, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
