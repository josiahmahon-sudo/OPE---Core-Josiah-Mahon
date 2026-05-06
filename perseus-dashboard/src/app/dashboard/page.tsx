import { getDashboardKPIs } from "@/lib/queries/kpis";
import { getMonthlyRevenue, getTopCustomers, getInvoiceTypeBreakdown } from "@/lib/queries/revenue";
import { getAttentionItems } from "@/lib/queries/attention";
import { DashboardClient } from "./_components/dashboard-client";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const kpis = getDashboardKPIs();
  const revenueData = getMonthlyRevenue(18);
  const topCustomers = getTopCustomers(8);
  const invoiceTypes = getInvoiceTypeBreakdown();
  const attentionItems = getAttentionItems();

  return (
    <div className="p-8">
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-foreground">Good morning</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Here&apos;s how Perseus Equipment is performing today.
        </p>
      </div>

      <DashboardClient
        kpis={kpis}
        revenueData={revenueData}
        topCustomers={topCustomers}
        invoiceTypes={invoiceTypes}
        attentionItems={attentionItems}
      />
    </div>
  );
}
