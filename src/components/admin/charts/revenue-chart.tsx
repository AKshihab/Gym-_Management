"use client";

import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RevenuePoint } from "@/lib/charts/revenue";
import { formatBDT } from "@/lib/format";

// Validated on the #171717 panel (dataviz validator, dark mode): blue and red pass CVD and contrast checks.
const INCOME = "#338ced";
const EXPENSES = "#e50914";
const NET = "#ffffff";

function compact(v: number) {
  const a = Math.abs(v);
  return `${v < 0 ? "-" : ""}৳${a >= 100000 ? `${(a / 100000).toFixed(1)}L` : a >= 1000 ? `${Math.round(a / 1000)}k` : a}`;
}

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  return (
    <div>
      <div className="h-72 w-full" role="img" aria-label="Income and expenses for the last 12 months, with net as a line">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="24%">
            <CartesianGrid vertical={false} stroke="#262626" />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#3a3a3a" }} tick={{ fill: "#8c8c8c", fontSize: 12 }} />
            <YAxis tickFormatter={compact} tickLine={false} axisLine={false} width={56} tick={{ fill: "#8c8c8c", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              contentStyle={{ background: "#0b0b0b", border: "1px solid #3a3a3a", borderRadius: 6, color: "#d4d4d4" }}
              labelStyle={{ color: "#ffffff", fontWeight: 600 }}
              itemStyle={{ color: "#d4d4d4" }}
              formatter={(value) => formatBDT(Number(value))}
              labelFormatter={(_, payload) => {
                const m = payload?.[0]?.payload?.month as string | undefined;
                return m ?? "";
              }}
            />
            <Legend iconType="square" wrapperStyle={{ color: "#d4d4d4", fontSize: 13, paddingTop: 8 }} />
            <Bar isAnimationActive={false} dataKey="income" name="Income" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={18} />
            <Bar isAnimationActive={false} dataKey="expenses" name="Expenses" fill={EXPENSES} radius={[4, 4, 0, 0]} maxBarSize={18} />
            <Line isAnimationActive={false} dataKey="net" name="Net" type="monotone" stroke={NET} strokeWidth={2} dot={{ r: 3, fill: NET, stroke: "#171717", strokeWidth: 2 }} activeDot={{ r: 5 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-smoke hover:text-chalk">Show as table</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead className="text-smoke">
            <tr>
              <th className="py-1 font-medium">Month</th>
              <th className="py-1 text-right font-medium">Income</th>
              <th className="py-1 text-right font-medium">Expenses</th>
              <th className="py-1 text-right font-medium">Net</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.month} className="border-t border-iron">
                <td className="py-1">{r.month}</td>
                <td className="py-1 text-right">{formatBDT(r.income)}</td>
                <td className="py-1 text-right">{formatBDT(r.expenses)}</td>
                <td className="py-1 text-right">{formatBDT(r.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
