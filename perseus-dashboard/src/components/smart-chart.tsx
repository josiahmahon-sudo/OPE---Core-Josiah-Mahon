"use client";

import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Rectangle, Sector,
} from "recharts";
import type { ChartType } from "@/lib/chart-utils";
import { getChartConfig } from "@/lib/chart-utils";

type ResultRow = Record<string, string | number | null>;

export interface DrillItem {
  label: string;
  labelKey: string;
  value: string | number | null;
  valueKey: string;
  row: ResultRow;
}

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function fmtVal(val: unknown): string {
  const n = Number(val);
  if (isNaN(n)) return String(val ?? "");
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  if (Number.isInteger(n)) return n.toLocaleString();
  return n.toFixed(2);
}

function fmtFull(val: unknown): string {
  const n = Number(val);
  if (isNaN(n)) return String(val ?? "");
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function truncate(s: string, max = 16): string {
  return s.length > max ? s.slice(0, max) + "…" : s;
}

// Pop-out active bar
function ActiveBar(props: Record<string, unknown>) {
  const { x, y, width, height, fill } = props as {
    x: number; y: number; width: number; height: number; fill: string;
  };
  const pad = 3;
  return (
    <Rectangle
      x={Number(x) - pad}
      y={Number(y) - 2}
      width={Number(width) + pad * 2}
      height={Number(height) + 2}
      fill={fill}
      radius={6}
      style={{ filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.22))", cursor: "pointer" }}
    />
  );
}

// Pop-out active pie sector
function ActivePieSector(props: Record<string, unknown>) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props as {
    cx: number; cy: number; innerRadius: number; outerRadius: number;
    startAngle: number; endAngle: number; fill: string;
  };
  return (
    <Sector
      cx={cx} cy={cy}
      innerRadius={Number(innerRadius) - 4}
      outerRadius={Number(outerRadius) + 10}
      startAngle={startAngle} endAngle={endAngle}
      fill={fill}
      style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.22))", cursor: "pointer" }}
    />
  );
}

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "12px",
  fontSize: "12px",
  boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
};

interface Props {
  rows: ResultRow[];
  columns: string[];
  chartType: ChartType;
  height?: number;
  onDrill?: (item: DrillItem) => void;
}

export function SmartChart({ rows, columns, chartType, height = 280, onDrill }: Props) {
  const { labelKey, valueKeys } = getChartConfig(rows, columns);

  const data = rows.map(r => {
    const out: Record<string, unknown> = { ...r };
    valueKeys.forEach(k => { out[k] = Number(r[k]) || 0; });
    out[labelKey] = String(r[labelKey] ?? "");
    return out;
  });

  function handleClick(payload: Record<string, unknown>) {
    if (!onDrill) return;
    const label = String(payload[labelKey] ?? "");
    const value = payload[valueKeys[0]] as string | number | null;
    const originalRow = rows.find(r => String(r[labelKey]) === label) ?? rows[0];
    onDrill({ label, labelKey, value, valueKey: valueKeys[0], row: originalRow });
  }

  if (chartType === "bar") {
    const isHorizontal = data.length > 6;
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          layout={isHorizontal ? "vertical" : "horizontal"}
          margin={isHorizontal ? { left: 120, right: 16, top: 4, bottom: 4 } : { left: 0, right: 16, top: 4, bottom: 40 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          {isHorizontal ? (
            <>
              <YAxis type="category" dataKey={labelKey} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={120} tickFormatter={v => truncate(String(v), 18)} />
              <XAxis type="number" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickFormatter={fmtVal} />
            </>
          ) : (
            <>
              <XAxis dataKey={labelKey} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} angle={-35} textAnchor="end" height={56} tickFormatter={v => truncate(String(v), 14)} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickFormatter={fmtVal} width={56} />
            </>
          )}
          <Tooltip
            formatter={v => [fmtFull(v)]}
            contentStyle={tooltipStyle}
            cursor={{ fill: "var(--accent)", opacity: 0.4 } as object}
          />
          {valueKeys.length > 1 && <Legend formatter={v => <span style={{ fontSize: 11 }}>{v}</span>} />}
          {valueKeys.map((k, i) => (
            <Bar
              key={k}
              dataKey={k}
              fill={CHART_COLORS[i % CHART_COLORS.length]}
              radius={isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              maxBarSize={48}
              cursor={onDrill ? "pointer" : "default"}
              onClick={onDrill ? (d: unknown) => handleClick(d as Record<string, unknown>) : undefined}
              activeBar={<ActiveBar fill={CHART_COLORS[i % CHART_COLORS.length]} />}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "line") {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ left: 0, right: 16, top: 4, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey={labelKey} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} angle={-35} textAnchor="end" height={56} tickFormatter={v => truncate(String(v), 10)} />
          <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickFormatter={fmtVal} width={56} />
          <Tooltip formatter={v => [fmtFull(v)]} contentStyle={tooltipStyle} />
          {valueKeys.length > 1 && <Legend formatter={v => <span style={{ fontSize: 11 }}>{v}</span>} />}
          {valueKeys.map((k, i) => (
            <Line
              key={k}
              type="monotone"
              dataKey={k}
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={2.5}
              dot={{ r: 4, fill: CHART_COLORS[i % CHART_COLORS.length], cursor: onDrill ? "pointer" : "default" }}
              activeDot={{
                r: 7,
                fill: CHART_COLORS[i % CHART_COLORS.length],
                stroke: "var(--card)",
                strokeWidth: 2,
                cursor: onDrill ? "pointer" : "default",
                onClick: onDrill ? (_: unknown, payload: unknown) => handleClick((payload as { payload: Record<string, unknown> }).payload) : undefined,
                style: { filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.25))" },
              }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "pie") {
    const valueKey = valueKeys[0];
    return (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={labelKey}
            cx="50%"
            cy="45%"
            innerRadius={Math.floor(height * 0.18)}
            outerRadius={Math.floor(height * 0.32)}
            strokeWidth={2}
            stroke="var(--card)"
            cursor={onDrill ? "pointer" : "default"}
            activeShape={<ActivePieSector />}
            onClick={onDrill ? (d: unknown) => handleClick(d as Record<string, unknown>) : undefined}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={v => [fmtFull(v), valueKey]}
            contentStyle={tooltipStyle}
          />
          <Legend formatter={v => <span style={{ fontSize: 11 }}>{truncate(String(v), 20)}</span>} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  return null;
}
