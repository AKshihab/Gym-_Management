"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate } from "@/lib/format";

/** Heaviest weight per day for one exercise. One series, named in the panel title: no legend. */
export function ProgressChart({ data, exercise }: { data: Array<{ date: string; weightKg: number }>; exercise: string }) {
  return (
    <div className="h-64 w-full" role="img" aria-label={`${exercise} best lift: ${data.map((d) => `${formatDate(d.date)} ${d.weightKg} kg`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 16, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke="#262626" />
          <XAxis dataKey="date" tickFormatter={(d) => formatDate(d).slice(0, -5)} tickLine={false} axisLine={{ stroke: "#3a3a3a" }} tick={{ fill: "#8c8c8c", fontSize: 12 }} minTickGap={16} />
          <YAxis unit=" kg" tickLine={false} axisLine={false} tick={{ fill: "#8c8c8c", fontSize: 12 }} width={64} domain={["dataMin - 5", "dataMax + 5"]} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: "#0b0b0b", border: "1px solid #3a3a3a", borderRadius: 6, color: "#d4d4d4" }}
            labelStyle={{ color: "#ffffff", fontWeight: 600 }}
            labelFormatter={(d) => formatDate(String(d))}
            formatter={(v) => [`${v} kg`, "Best lift"]}
          />
          <Line type="monotone" dataKey="weightKg" stroke="#338ced" strokeWidth={2} dot={{ r: 4, fill: "#338ced", stroke: "#171717", strokeWidth: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
