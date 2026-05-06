import { getInvoiceList } from "@/lib/queries/sales";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { ShoppingCart, Search, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ClickableRow } from "@/components/clickable-row";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  finalized: "bg-green-100 text-green-700 border-green-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",
  voided: "bg-red-100 text-red-600 border-red-200",
  committed: "bg-blue-100 text-blue-700 border-blue-200",
  quote: "bg-purple-100 text-purple-700 border-purple-200",
  draft: "bg-gray-100 text-gray-500 border-gray-200",
};

const TYPE_LABELS: Record<string, string> = { in: "Invoice", wo: "Work Order", rl: "Rental" };

interface PageProps {
  searchParams: Promise<{ q?: string; type?: string; page?: string; yearMonth?: string }>;
}

export default async function SalesPage({ searchParams }: PageProps) {
  const { q, type, page = "1", yearMonth } = await searchParams;
  const pageNum = Math.max(1, Number(page));
  const limit = 50;
  const offset = (pageNum - 1) * limit;

  const { rows, total } = getInvoiceList({ limit, offset, search: q, invoiceType: type, yearMonth });
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-primary" /> Sales & Invoices
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {total.toLocaleString()} invoices · showing {rows.length} on page {pageNum}
            {yearMonth && (
              <> · <Link href="/sales" className="text-primary hover:underline font-medium">{yearMonth} ×</Link></>
            )}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <form className="relative flex-1 max-w-sm" action="/sales" method="GET">
          {type && <input type="hidden" name="type" value={type} />}
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search customer, invoice #…" className="pl-9" />
        </form>
        <div className="flex gap-2">
          {[
            { key: "", label: "All Types" },
            { key: "in", label: "Sales Invoice" },
            { key: "wo", label: "Work Orders" },
            { key: "rl", label: "Rentals" },
          ].map((t) => (
            <Link
              key={t.key}
              href={`/sales?${q ? `q=${encodeURIComponent(q)}&` : ""}${t.key ? `type=${t.key}` : ""}`}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                (type ?? "") === t.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Invoice #</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customer</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Type</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Salesperson</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                  No invoices found{q ? ` for "${q}"` : ""}.
                </td>
              </tr>
            )}
            {rows.map((inv) => (
              <ClickableRow key={inv.invoiceDocId} href={`/sales/${inv.invoiceDocId}`} className="border-b border-border last:border-0 group">
                <td className="px-4 py-3 font-mono text-xs">{inv.invoiceNo}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground group-hover:text-primary transition-colors">{inv.customerName}</p>
                  <p className="text-xs text-muted-foreground">{inv.customerNo}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(inv.activityDate)}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{TYPE_LABELS[inv.invoiceType] ?? inv.invoiceType}</td>
                <td className="px-4 py-3">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-xs font-semibold border",
                    STATUS_STYLES[inv.status] ?? "bg-gray-100 text-gray-500 border-gray-200"
                  )}>
                    {inv.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{inv.salesPersonName ?? "—"}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatCurrency(inv.totalInvoice)}</td>
                <td className="px-4 py-3 text-right">
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary inline transition-colors" />
                </td>
              </ClickableRow>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {pageNum} of {totalPages}</span>
          <div className="flex gap-2">
            {pageNum > 1 && (
              <Link
                href={`/sales?${q ? `q=${encodeURIComponent(q)}&` : ""}${type ? `type=${type}&` : ""}page=${pageNum - 1}`}
                className="px-3 py-1.5 rounded-md border border-border text-sm hover:bg-accent transition-colors"
              >
                Previous
              </Link>
            )}
            {pageNum < totalPages && (
              <Link
                href={`/sales?${q ? `q=${encodeURIComponent(q)}&` : ""}${type ? `type=${type}&` : ""}page=${pageNum + 1}`}
                className="px-3 py-1.5 rounded-md border border-border text-sm hover:bg-accent transition-colors"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
