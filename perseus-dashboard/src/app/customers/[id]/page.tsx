import { getCustomerProfile } from "@/lib/queries/customers";
import { computeHealthScore, formatCurrency, formatCurrencyFull, formatDate } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Mail, Phone, MapPin, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, string> = { in: "Invoice", wo: "Work Order", rl: "Rental" };
const STATUS_STYLES: Record<string, string> = {
  finalized: "bg-green-100 text-green-700 border-green-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",
  voided: "bg-red-100 text-red-600 border-red-200",
  committed: "bg-blue-100 text-blue-700 border-blue-200",
  quote: "bg-purple-100 text-purple-700 border-purple-200",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerProfilePage({ params }: PageProps) {
  const { id } = await params;
  const profile = getCustomerProfile(Number(id));
  if (!profile) notFound();

  const health = computeHealthScore({
    daysSinceLastPurchase: profile.lastPurchaseDate
      ? Math.floor((Date.now() - new Date(profile.lastPurchaseDate).getTime()) / 86_400_000)
      : 9999,
    invoicesLast12Months: profile.invoicesLast12,
    invoicesPrev12Months: profile.invoicesPrev12,
  });

  const healthColors = {
    Healthy: "bg-green-100 text-green-700 border-green-300",
    Watch: "bg-amber-100 text-amber-700 border-amber-300",
    "At Risk": "bg-red-100 text-red-700 border-red-300",
  };

  return (
    <div className="p-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-5">
        <Link href="/customers" className="hover:text-primary transition-colors flex items-center gap-1">
          <ChevronLeft className="w-3.5 h-3.5" /> Customers
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{profile.customerName}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{profile.customerName}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Customer # {profile.customerNo}
            {profile.address && <span> · {profile.address}</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {profile.creditHoldFlag === 1 && (
            <span className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 border border-red-200 rounded-full text-xs font-semibold">
              <CreditCard className="w-3.5 h-3.5" /> Credit Hold
            </span>
          )}
          <span className={cn(
            "px-3 py-1.5 rounded-full text-xs font-semibold border",
            healthColors[health.label]
          )}>
            {health.label} · {health.score}/100
          </span>
          <span className={cn(
            "px-2.5 py-1 rounded-full text-xs font-semibold border",
            profile.isActive ? "bg-green-100 text-green-700 border-green-200" : "bg-gray-100 text-gray-500 border-gray-200"
          )}>
            {profile.isActive ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      {/* KPI Bar */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Revenue", value: formatCurrency(profile.totalRevenue) },
          { label: "Total Invoices", value: profile.invoiceCount.toLocaleString() },
          { label: "Last Purchase", value: formatDate(profile.lastPurchaseDate) },
          { label: "Credit Limit", value: profile.creditLimit > 0 ? formatCurrencyFull(profile.creditLimit) : "None set" },
        ].map((stat) => (
          <div key={stat.label} className="bg-card rounded-lg border border-border p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{stat.label}</p>
            <p className="text-lg font-bold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Contacts */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Contacts</h3>
          {profile.contacts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No contacts on file.</p>
          ) : (
            <div className="space-y-3">
              {profile.contacts.map((c, i) => (
                <div key={i} className="text-sm">
                  <p className="font-medium text-foreground">{c.firstName} {c.lastName}</p>
                  {c.email && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3" /> {c.email}
                    </p>
                  )}
                  {c.phone && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {c.phone}
                    </p>
                  )}
                  {!c.email && !c.phone && (
                    <p className="text-xs text-amber-600 mt-0.5">No contact info on file</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Parts */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Most Purchased Parts</h3>
          {profile.topParts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No parts history found.</p>
          ) : (
            <div className="space-y-2">
              {profile.topParts.slice(0, 8).map((p, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground truncate">{p.partNo}</p>
                    <p className="text-muted-foreground truncate">{p.description}</p>
                  </div>
                  <div className="text-right ml-3 shrink-0">
                    <p className="font-semibold">{formatCurrency(p.revenue)}</p>
                    <p className="text-muted-foreground">qty {Math.round(p.qty)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Health Explanation */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Health Score Breakdown</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Recency (last purchase)</span>
                <span className="font-medium">
                  {profile.lastPurchaseDate
                    ? `${Math.floor((Date.now() - new Date(profile.lastPurchaseDate).getTime()) / 86_400_000)} days ago`
                    : "Never"}
                </span>
              </div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Invoices (last 12 months)</span>
                <span className="font-medium">{profile.invoicesLast12}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">vs. prior 12 months</span>
                <span className={cn(
                  "font-medium",
                  profile.invoicesLast12 >= profile.invoicesPrev12 ? "text-green-600" : "text-red-500"
                )}>
                  {profile.invoicesPrev12} → {profile.invoicesLast12}
                  {profile.invoicesPrev12 > 0 && (
                    <span> ({profile.invoicesLast12 >= profile.invoicesPrev12 ? "+" : ""}{Math.round(((profile.invoicesLast12 - profile.invoicesPrev12) / profile.invoicesPrev12) * 100)}%)</span>
                  )}
                </span>
              </div>
            </div>
            <div className="pt-3 border-t border-border">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Overall score</span>
                <span className={cn("text-sm font-bold", health.color)}>{health.score}/100 — {health.label}</span>
              </div>
              <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    health.label === "Healthy" ? "bg-green-500" : health.label === "Watch" ? "bg-amber-500" : "bg-red-500"
                  )}
                  style={{ width: `${health.score}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="mt-6 bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold">Recent Invoices</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/30 border-b border-border">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Invoice #</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Type</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Salesperson</th>
              <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {profile.recentInvoices.map((inv) => (
              <tr key={inv.invoiceDocId} className="border-b border-border last:border-0 hover:bg-accent/40 transition-colors group">
                <td className="px-4 py-2.5 font-mono text-xs text-foreground">{inv.invoiceNo}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{formatDate(inv.activityDate)}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{TYPE_LABELS[inv.invoiceType] ?? inv.invoiceType}</td>
                <td className="px-4 py-2.5">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-xs font-semibold border",
                    STATUS_STYLES[inv.status] ?? "bg-gray-100 text-gray-600 border-gray-200"
                  )}>
                    {inv.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-muted-foreground text-xs">{inv.salesPersonName ?? "—"}</td>
                <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(inv.totalInvoice)}</td>
                <td className="px-4 py-2.5 text-right">
                  <Link href={`/sales/${inv.invoiceDocId}`}>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary inline transition-colors" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
