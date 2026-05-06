import { getUnitInventory, getUnitStockSummary } from "@/lib/queries/inventory";
import { formatCurrencyFull, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Truck } from "lucide-react";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

function agingClass(days: number) {
  if (days > 90) return "bg-red-100 text-red-700";
  if (days > 30) return "bg-amber-100 text-amber-700";
  return "bg-green-100 text-green-700";
}

export default async function UnitsPage({ searchParams }: PageProps) {
  const { status } = await searchParams;
  const summary = getUnitStockSummary();
  const units = getUnitInventory({ stockStatus: status, limit: 300 });

  const totalInStock = summary.find(s => s.status === "instock");

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Truck className="w-6 h-6 text-primary" /> Equipment Inventory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {totalInStock ? `${totalInStock.count} units in stock · ${formatCurrencyFull(totalInStock.totalRetail)} retail value` : "Equipment inventory overview"}
          </p>
        </div>
      </div>

      {/* Stock Status Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Link
          href="/inventory/units"
          className={cn(
            "bg-card rounded-xl border-2 p-5 shadow-sm hover:shadow-md transition-shadow",
            !status ? "border-primary" : "border-border"
          )}
        >
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">All Units</p>
          <p className="text-2xl font-bold">{units.length.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1">Active in system</p>
        </Link>
        {summary.map((s) => (
          <Link
            key={s.status}
            href={`/inventory/units?status=${s.status}`}
            className={cn(
              "bg-card rounded-xl border-2 p-5 shadow-sm hover:shadow-md transition-shadow",
              status === s.status ? "border-primary" : "border-border"
            )}
          >
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{s.label}</p>
            <p className="text-2xl font-bold">{s.count.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">{formatCurrencyFull(s.totalRetail)} retail value</p>
          </Link>
        ))}
      </div>

      {/* Units Table */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">
              {status ? summary.find(s => s.status === status)?.label ?? status : "All Units"}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Showing {units.length} units
              {status === "instock" && " · color indicates days on lot"}
            </p>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/30 border-b border-border">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stock #</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Make / Model</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Year</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Category</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Condition</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cost</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Retail</th>
              {(status === "instock" || !status) && (
                <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Days on Lot</th>
              )}
            </tr>
          </thead>
          <tbody>
            {units.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center py-12 text-muted-foreground text-sm">No units found.</td>
              </tr>
            )}
            {units.map((u) => (
              <tr key={u.unitId} className="border-b border-border last:border-0 hover:bg-accent/30 transition-colors">
                <td className="px-4 py-2.5 font-mono text-xs">{u.stockNo || "—"}</td>
                <td className="px-4 py-2.5">
                  <p className="font-medium">{[u.make, u.model].filter(Boolean).join(" ") || "—"}</p>
                </td>
                <td className="px-4 py-2.5 text-muted-foreground">{u.year || "—"}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{u.category || "—"}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{u.condition || "—"}</td>
                <td className="px-4 py-2.5">
                  <span className="text-xs capitalize font-medium">{u.stockStatus}</span>
                </td>
                <td className="px-4 py-2.5 text-right text-muted-foreground">
                  {u.baseCost > 0 ? formatCurrencyFull(u.baseCost) : "—"}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold">
                  {u.baseRetail > 0 ? formatCurrencyFull(u.baseRetail) : "—"}
                </td>
                {(status === "instock" || !status) && (
                  <td className="px-4 py-2.5 text-center">
                    {u.daysOnLot > 0 ? (
                      <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", agingClass(u.daysOnLot))}>
                        {u.daysOnLot}d
                      </span>
                    ) : "—"}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
