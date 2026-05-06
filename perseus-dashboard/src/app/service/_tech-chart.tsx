"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

interface TechWorkload {
  techName: string;
  openOrders: number;
  totalHours: number;
}

export function TechChart({ data }: { data: TechWorkload[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data.slice(0, 10)} layout="vertical" margin={{ left: 90, right: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey="techName"
          tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
          tickLine={false}
          axisLine={false}
          width={90}
        />
        <Tooltip
          contentStyle={{ fontSize: 11, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }}
        />
        <Legend formatter={(v) => <span style={{ fontSize: 11 }}>{v === "openOrders" ? "Open Work Orders" : "Hours Logged"}</span>} />
        <Bar dataKey="openOrders" name="openOrders" fill="var(--color-chart-1)" radius={[0, 4, 4, 0]} />
        <Bar dataKey="totalHours" name="totalHours" fill="var(--color-chart-2)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
