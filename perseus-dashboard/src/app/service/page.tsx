import { getOpenWorkOrders, getTechnicianWorkload, getWOStatusSummary } from "@/lib/queries/service";
import { formatCurrencyFull, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { TechChart } from "./_tech-chart";
import { ClickableRow } from "@/components/clickable-row";

export const dynamic = "force-dynamic";

function agingClass(days: number) {
  if (days > 30) return "bg-red-100 text-red-700 border-red-200";
  if (days > 14) return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-green-100 text-green-700 border-green-200";
}

export default function ServicePage() {
  const workOrders = getOpenWorkOrders(150);
  const techWorkload = getTechnicianWorkload();
  const statusSummary = getWOStatusSummary();

  const totalOpen = workOrders.length;
  const avgDays = totalOpen > 0
    ? Math.round(workOrders.reduce((s, w) => s + w.daysOpen, 0) / totalOpen)
    : 0;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Wrench className="w-6 h-6 text-primary" /> Service & Work Orders
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {totalOpen} open work orders · average {avgDays} days open
          </p>
        </div>
      </div>

      {/* Status Summary Cards */}
      <div className="flex gap-3 flex-wrap mb-6">
        {statusSummary.slice(0, 6).map((s) => (
          <div key={s.status} className="bg-card rounded-lg border border-border px-4 py-3 shadow-sm">
            <p className="text-xs text-muted-foreground">{s.status}</p>
            <p className="text-xl font-bold text-foreground">{s.count}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Technician Workload Chart */}
        <div className="col-span-2 bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">Technician Workload</h3>
          <TechChart data={techWorkload} />
        </div>

        {/* Tech Summary Table */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Technician Summary</h3>
          <div className="space-y-2">
            {techWorkload.slice(0, 8).map((t) => (
              <div key={t.techName} className="flex items-center justify-between text-xs">
                <span className="font-medium truncate flex-1">{t.techName}</span>
                <span className="text-muted-foreground ml-2">{t.openOrders} work orders</span>
                <span className="text-muted-foreground ml-2">{t.totalHours.toFixed(0)} hours</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Work Orders Table */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold">Open Work Orders</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Color-coded by age — red = over 30 days, amber = 14–30 days, green = under 14 days</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/30 border-b border-border">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Invoice #</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customer</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Technician</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Unit</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estimate</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Opened</th>
              <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Age</th>
            </tr>
          </thead>
          <tbody>
            {workOrders.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-muted-foreground text-sm">No open work orders found.</td>
              </tr>
            )}
            {workOrders.map((wo) => (
              <ClickableRow key={wo.invoiceDocId} href={`/sales/${wo.invoiceDocId}`} className="border-b border-border last:border-0 group">
                <td className="px-4 py-2.5 font-mono text-xs text-primary group-hover:underline">{wo.invoiceNo}</td>
                <td className="px-4 py-2.5 font-medium text-foreground max-w-xs truncate group-hover:text-primary transition-colors">{wo.customerName}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{wo.wOStatus}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{wo.techName || "Unassigned"}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-xs truncate">{wo.unitDescription || "—"}</td>
                <td className="px-4 py-2.5 text-right text-muted-foreground">
                  {wo.estimate > 0 ? formatCurrencyFull(wo.estimate) : "—"}
                </td>
                <td className="px-4 py-2.5 text-right text-muted-foreground">{formatDate(wo.activityDate)}</td>
                <td className="px-4 py-2.5 text-center">
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold border", agingClass(wo.daysOpen))}>
                    {wo.daysOpen} {wo.daysOpen === 1 ? "day" : "days"}
                  </span>
                </td>
              </ClickableRow>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
