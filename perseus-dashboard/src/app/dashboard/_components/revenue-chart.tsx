"use client";

import { useRouter } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell, Rectangle,
} from "recharts";
import type { MonthlyRevenue } from "@/lib/queries/revenue";

interface Props { data: MonthlyRevenue[] }

function formatY(val: number) {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
  return `$${val}`;
}
function formatFull(val: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);
}

// Custom active bar shape that "pops"
function ActiveBar(props: Record<string, unknown>) {
  const { x, y, width, height, fill } = props as {
    x: number; y: number; width: number; height: number; fill: string;
  };
  const pad = 2;
  return (
    <Rectangle
      x={Number(x) - pad}
      y={Number(y) - pad}
      width={Number(width) + pad * 2}
      height={Number(height) + pad * 2}
      fill={fill}
      radius={4}
      style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.2))" }}
    />
  );
}

export function RevenueChart({ data }: Props) {
  const router = useRouter();

  function handleBarClick(payload: unknown) {
    const p = payload as { yearMonth?: string } | null;
    if (p?.yearMonth) router.push(`/sales?yearMonth=${p.yearMonth}`);
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          tickLine={false} axisLine={false}
        />
        <YAxis
          tickFormatter={formatY}
          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          tickLine={false} axisLine={false} width={56}
        />
        <Tooltip
          cursor={{ fill: "var(--accent)", opacity: 0.5, radius: 4 } as object}
          formatter={(val, name) => {
            const labels: Record<string, string> = { inRevenue: "Sales", woRevenue: "Work Orders", rlRevenue: "Rentals" };
            return [formatFull(Number(val)), labels[String(name)] ?? String(name)];
          }}
          contentStyle={{
            background: "var(--card)", border: "1px solid var(--border)",
            borderRadius: "12px", fontSize: "12px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
          }}
          labelStyle={{ fontWeight: 600, marginBottom: 4 }}
        />
        <Legend formatter={(val) => {
          const m: Record<string, string> = { inRevenue: "Sales", woRevenue: "Work Orders", rlRevenue: "Rentals" };
          return <span style={{ fontSize: 11 }}>{m[val] ?? val}</span>;
        }} />
        <Bar dataKey="inRevenue" stackId="a" fill="var(--color-chart-1)"
          cursor="pointer" onClick={handleBarClick} activeBar={<ActiveBar fill="var(--color-chart-1)" />} />
        <Bar dataKey="woRevenue" stackId="a" fill="var(--color-chart-2)"
          cursor="pointer" onClick={handleBarClick} activeBar={<ActiveBar fill="var(--color-chart-2)" />} />
        <Bar dataKey="rlRevenue" stackId="a" fill="var(--color-chart-3)" radius={[4, 4, 0, 0]}
          cursor="pointer" onClick={handleBarClick} activeBar={<ActiveBar fill="var(--color-chart-3)" />} />
      </BarChart>
    </ResponsiveContainer>
  );
}
