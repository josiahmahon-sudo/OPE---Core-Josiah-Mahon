import { getInvoiceDetail } from "@/lib/queries/sales";
import { formatCurrencyFull, formatDate } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  finalized: "bg-green-100 text-green-700 border-green-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",
  voided: "bg-red-100 text-red-600 border-red-200",
};

const TYPE_LABELS: Record<string, string> = { in: "Sales Invoice", wo: "Work Order", rl: "Rental Invoice" };
const ITEM_TYPE_LABELS: Record<string, string> = { p: "Part", u: "Unit", l: "Labor", m: "Misc", r: "Rental" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({ params }: PageProps) {
  const { id } = await params;
  const inv = getInvoiceDetail(Number(id));
  if (!inv) notFound();

  return (
    <div className="p-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-5">
        <Link href="/sales" className="hover:text-primary flex items-center gap-1">
          <ChevronLeft className="w-3.5 h-3.5" /> Sales & Invoices
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{inv.invoiceNo}</span>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Invoice Header */}
        <div className="col-span-2 bg-card rounded-xl border border-border p-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-foreground">Invoice {inv.invoiceNo}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">{TYPE_LABELS[inv.invoiceType] ?? inv.invoiceType} · {formatDate(inv.activityDate)}</p>
            </div>
            <span className={cn(
              "px-3 py-1.5 rounded-full text-xs font-semibold border capitalize",
              STATUS_STYLES[inv.status] ?? "bg-gray-100 text-gray-500 border-gray-200"
            )}>
              {inv.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Customer</p>
              <Link href={`/customers/${inv.customerId}`} className="font-semibold text-primary hover:underline">
                {inv.customerName}
              </Link>
              <p className="text-xs text-muted-foreground">{inv.customerNo}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Billing Address</p>
              <p className="text-foreground">{inv.billingAdd1 || "—"}</p>
              <p className="text-muted-foreground">{[inv.billingCity, inv.billingState].filter(Boolean).join(", ") || ""}</p>
            </div>
            {inv.salesPersonName && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Salesperson</p>
                <p className="text-foreground">{inv.salesPersonName}</p>
              </div>
            )}
            {inv.poRefNo && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">PO Reference</p>
                <p className="text-foreground">{inv.poRefNo}</p>
              </div>
            )}
          </div>
        </div>

        {/* Totals */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-4">Invoice Summary</p>
            <div className="space-y-2 text-sm">
              {inv.discountAmt > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="text-red-600">−{formatCurrencyFull(inv.discountAmt)}</span>
                </div>
              )}
              {inv.taxTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatCurrencyFull(inv.taxTotal)}</span>
                </div>
              )}
            </div>
          </div>
          <div className="pt-4 border-t border-border">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-muted-foreground">Invoice Total</span>
              <span className="text-2xl font-bold text-foreground">{formatCurrencyFull(inv.totalInvoice)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Line Items */}
      {inv.lineItems.length > 0 && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden mb-4">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-sm font-semibold">Line Items</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/30 border-b border-border">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Line</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Type</th>
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Description</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Quantity</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Unit Price</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Net</th>
              </tr>
            </thead>
            <tbody>
              {inv.lineItems.map((item) => (
                <tr key={item.itemId} className="border-b border-border last:border-0 hover:bg-accent/30">
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{item.lineNo}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{ITEM_TYPE_LABELS[item.itemType] ?? item.itemType}</td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{item.displayText || item.description}</p>
                    {item.displayText && item.description && item.displayText !== item.description && (
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{item.qty}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{item.price > 0 ? formatCurrencyFull(item.price) : "—"}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrencyFull(item.netExt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Misc Charges */}
      {inv.miscCharges.length > 0 && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-sm font-semibold">Miscellaneous Charges</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/30 border-b border-border">
                <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Description</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Quantity</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Price</th>
                <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase">Net</th>
              </tr>
            </thead>
            <tbody>
              {inv.miscCharges.map((mc, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  <td className="px-4 py-2.5">{mc.description}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{mc.qty}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">{formatCurrencyFull(mc.price)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrencyFull(mc.netExt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
