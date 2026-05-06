"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import type { InvoiceTypeBreakdown } from "@/lib/queries/revenue";

const COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
];

function fmt(val: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);
}

export function InvoiceDonut({ data }: { data: InvoiceTypeBreakdown[] }) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  function handleClick(entry: InvoiceTypeBreakdown) {
    router.push(`/sales?type=${entry.type}`);
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          dataKey="revenue"
          nameKey="label"
          cx="50%"
          cy="45%"
          innerRadius={54}
          outerRadius={activeIndex !== null ? 86 : 82}
          strokeWidth={2}
          stroke="var(--card)"
          cursor="pointer"
          onClick={(entry: unknown) => handleClick(entry as InvoiceTypeBreakdown)}
          onMouseLeave={() => setActiveIndex(null)}
        >
          {data.map((_, i) => (
            <Cell
              key={i}
              fill={COLORS[i % COLORS.length]}
              opacity={activeIndex === null || activeIndex === i ? 1 : 0.55}
              style={{
                transform: activeIndex === i ? "scale(1.06)" : "scale(1)",
                transformOrigin: "center",
                filter: activeIndex === i ? "drop-shadow(0 4px 12px rgba(0,0,0,0.20))" : "none",
                transition: "all 0.15s ease",
                cursor: "pointer",
              }}
              onMouseEnter={() => setActiveIndex(i)}
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(val) => [fmt(Number(val)), "Revenue"]}
          contentStyle={{
            background: "var(--card)", border: "1px solid var(--border)",
            borderRadius: "12px", fontSize: "12px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
          }}
        />
        <Legend formatter={(val) => <span style={{ fontSize: 11 }}>{val}</span>} />
      </PieChart>
    </ResponsiveContainer>
  );
}
