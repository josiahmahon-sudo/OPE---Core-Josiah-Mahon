"use client";

import { useEffect, useState } from "react";
import { formatCurrency, formatCurrencyFull, cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import { Package, TrendingUp } from "lucide-react";

interface TopPart {
  partId: number; partNo: string; description: string; mfgCode: string;
  totalQty: number; totalRevenue: number; avgCost: number;
  estimatedMargin: number; invoiceCount: number;
}

interface MfgRevenue {
  mfgCode: string; mfgName: string; revenue: number; qty: number;
}

const COLORS = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

function fmt(v: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);
}

export default function PartsPage() {
  const [parts, setParts] = useState<TopPart[]>([]);
  const [mfg, setMfg] = useState<MfgRevenue[]>([]);
  const [sortBy, setSortBy] = useState<"revenue" | "qty" | "margin">("revenue");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/inventory/parts").then(r => r.json()),
      fetch("/api/inventory/manufacturers").then(r => r.json()),
    ]).then(([p, m]) => {
      setParts(p);
      setMfg(m);
      setLoading(false);
    });
  }, []);

  const sorted = [...parts].sort((a, b) => {
    if (sortBy === "qty") return b.totalQty - a.totalQty;
    if (sortBy === "margin") return b.estimatedMargin - a.estimatedMargin;
    return b.totalRevenue - a.totalRevenue;
  });

  const marginPct = (p: TopPart) =>
    p.totalRevenue > 0 ? ((p.estimatedMargin / p.totalRevenue) * 100).toFixed(0) : "—";

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-6 h-6 text-primary" /> Parts Inventory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Top selling parts by revenue, quantity, and estimated margin</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">Loading parts data…</div>
      ) : (
        <>
          {/* Charts row */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
              <h3 className="text-sm font-semibold mb-4">Top 10 Parts by Revenue</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={sorted.slice(0, 10)} layout="vertical" margin={{ left: 80, right: 20, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="partNo" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={80} />
                  <Tooltip formatter={(v) => [fmt(Number(v)), "Revenue"]} contentStyle={{ fontSize: 11, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                  <Bar dataKey="totalRevenue" fill="var(--color-chart-1)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
              <h3 className="text-sm font-semibold mb-4">Revenue by Manufacturer</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={mfg.slice(0, 6)} dataKey="revenue" nameKey="mfgName" cx="50%" cy="45%" outerRadius={75} strokeWidth={2} stroke="var(--card)">
                    {mfg.slice(0, 6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [fmt(Number(v)), "Revenue"]} contentStyle={{ fontSize: 11, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                  <Legend formatter={(v) => <span style={{ fontSize: 10 }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sort tabs + Table */}
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold">All Parts</h3>
              <div className="flex gap-2">
                {([["revenue", "By Revenue"], ["qty", "By Units Sold"], ["margin", "By Margin"]] as const).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setSortBy(key)}
                    className={cn(
                      "px-3 py-1 rounded-md text-xs font-medium transition-colors",
                      sortBy === key ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 border-b border-border">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Part #</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Description</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Manufacturer</th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Units Sold</th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revenue</th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estimated Margin</th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Margin %</th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Invoices</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => {
                  const mp = Number(marginPct(p));
                  return (
                    <tr key={p.partId} className="border-b border-border last:border-0 table-row-hover">
                      <td className="px-4 py-2.5 font-mono text-xs">{p.partNo}</td>
                      <td className="px-4 py-2.5 max-w-xs truncate text-muted-foreground text-xs">{p.description}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{p.mfgCode || "—"}</td>
                      <td className="px-4 py-2.5 text-right">{Math.round(p.totalQty).toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(p.totalRevenue)}</td>
                      <td className="px-4 py-2.5 text-right">{p.estimatedMargin > 0 ? formatCurrency(p.estimatedMargin) : "—"}</td>
                      <td className="px-4 py-2.5 text-right">
                        {p.estimatedMargin > 0 ? (
                          <span className={cn(
                            "text-xs font-semibold",
                            mp >= 30 ? "text-green-600" : mp >= 15 ? "text-amber-600" : "text-red-500"
                          )}>
                            {marginPct(p)}%
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground">{p.invoiceCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
