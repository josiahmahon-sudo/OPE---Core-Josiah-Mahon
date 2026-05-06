import { getCustomerList } from "@/lib/queries/customers";
import { computeHealthScore, formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Input } from "@/components/ui/input";

import { ChevronRight, Search, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ClickableRow } from "@/components/clickable-row";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ q?: string; sort?: string }>;
}

export default async function CustomersPage({ searchParams }: PageProps) {
  const { q, sort = "revenue" } = await searchParams;
  const customers = getCustomerList(200, q);

  // Pre-compute health scores so we can sort by them
  const withHealth = customers.map((c) => ({
    ...c,
    health: computeHealthScore({
      daysSinceLastPurchase: c.daysSinceLast,
      invoicesLast12Months: c.invoicesLast12,
      invoicesPrev12Months: c.invoicesPrev12,
    }),
  }));

  const sorted = [...withHealth].sort((a, b) => {
    if (sort === "recent")  return new Date(b.lastPurchaseDate ?? 0).getTime() - new Date(a.lastPurchaseDate ?? 0).getTime();
    if (sort === "invoices") return b.invoiceCount - a.invoiceCount;
    if (sort === "health")      return b.health.score - a.health.score;
    if (sort === "health_asc")  return a.health.score - b.health.score;
    return b.totalRevenue - a.totalRevenue;
  });

  const healthBadgeClass = {
    Healthy: "bg-green-100 text-green-700 border-green-200",
    Watch: "bg-amber-100 text-amber-700 border-amber-200",
    "At Risk": "bg-red-100 text-red-700 border-red-200",
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" /> Customers
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {customers.length} customers
            {sort === "health" && (
              <> — <span className="text-green-600 dark:text-green-400 font-medium">healthiest first</span></>
            )}
            {sort === "health_asc" && (
              <> — <span className="text-red-600 dark:text-red-400 font-medium">at-risk customers first</span></>
            )}
          </p>
        </div>
      </div>

      {/* Search + Sort */}
      <div className="flex gap-3 mb-5">
        <form className="relative flex-1 max-w-sm" action="/customers" method="GET">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search by name…"
            className="pl-9"
          />
        </form>
        <div className="flex gap-2">
          {[
            { key: "revenue",    label: "By Revenue" },
            { key: "recent",     label: "Most Recent" },
            { key: "invoices",   label: "Most Invoices" },
            { key: "health",     label: "Most Healthy" },
            { key: "health_asc", label: "Least Healthy" },
          ].map((s) => (
            <Link
              key={s.key}
              href={`/customers?${q ? `q=${encodeURIComponent(q)}&` : ""}sort=${s.key}`}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                sort === s.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customer</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revenue</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Invoices</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Last Purchase</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Health</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-muted-foreground text-sm">
                  No customers found{q ? ` for "${q}"` : ""}.
                </td>
              </tr>
            )}
            {sorted.map((c, i) => {
              const { health } = c;
              return (
                <ClickableRow key={c.customerId} href={`/customers/${c.customerId}`} className="border-b border-border last:border-0 group">
                  <td className="px-4 py-3 text-muted-foreground text-xs font-mono">{i + 1}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground group-hover:text-primary transition-colors">{c.customerName}</p>
                    <p className="text-xs text-muted-foreground">{c.customerNo}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{formatCurrency(c.totalRevenue)}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">{c.invoiceCount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">{formatDate(c.lastPurchaseDate)}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border",
                        healthBadgeClass[health.label]
                      )}
                      title={`Health score: ${health.score}/100`}
                    >
                      {health.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors inline" />
                  </td>
                </ClickableRow>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
