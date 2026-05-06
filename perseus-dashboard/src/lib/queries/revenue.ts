import { getDb } from "@/lib/db";

export interface MonthlyRevenue {
  month: string;      // "Jan 2025"
  yearMonth: string;  // "2025-01"
  revenue: number;
  invoiceCount: number;
  woRevenue: number;
  rlRevenue: number;
  inRevenue: number;
}

export function getMonthlyRevenue(months = 18): MonthlyRevenue[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT
      strftime('%Y-%m', ActivityDate) as yearMonth,
      COALESCE(SUM(CASE WHEN InvoiceType = 'in' THEN TotalInvoice ELSE 0 END), 0) as inRevenue,
      COALESCE(SUM(CASE WHEN InvoiceType = 'wo' THEN TotalInvoice ELSE 0 END), 0) as woRevenue,
      COALESCE(SUM(CASE WHEN InvoiceType = 'rl' THEN TotalInvoice ELSE 0 END), 0) as rlRevenue,
      COALESCE(SUM(TotalInvoice), 0) as revenue,
      COUNT(*) as invoiceCount
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND ActivityDate >= date('now', ?)
    GROUP BY yearMonth
    ORDER BY yearMonth ASC
  `).all(`-${months} months`) as Array<{
    yearMonth: string;
    inRevenue: number;
    woRevenue: number;
    rlRevenue: number;
    revenue: number;
    invoiceCount: number;
  }>;

  return rows.map((r) => {
    const [year, month] = r.yearMonth.split("-");
    const label = new Date(Number(year), Number(month) - 1, 1)
      .toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return { ...r, month: label };
  });
}

export interface TopCustomer {
  customerId: number;
  customerName: string;
  customerNo: string;
  revenue: number;
  invoiceCount: number;
}

export function getTopCustomers(limit = 10): TopCustomer[] {
  const db = getDb();
  return db.prepare(`
    SELECT
      CustomerId as customerId,
      CustomerName as customerName,
      CustomerNo as customerNo,
      COALESCE(SUM(TotalInvoice), 0) as revenue,
      COUNT(*) as invoiceCount
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND strftime('%Y', ActivityDate) = strftime('%Y', 'now')
    GROUP BY CustomerId, CustomerName, CustomerNo
    ORDER BY revenue DESC
    LIMIT ?
  `).all(limit) as TopCustomer[];
}

export interface InvoiceTypeBreakdown {
  type: string;
  label: string;
  revenue: number;
  count: number;
}

export function getInvoiceTypeBreakdown(): InvoiceTypeBreakdown[] {
  const db = getDb();
  const typeLabels: Record<string, string> = { in: "Sales Invoice", wo: "Work Order", rl: "Rental" };
  const rows = db.prepare(`
    SELECT
      InvoiceType as type,
      COALESCE(SUM(TotalInvoice), 0) as revenue,
      COUNT(*) as count
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND strftime('%Y', ActivityDate) = strftime('%Y', 'now')
    GROUP BY InvoiceType
    ORDER BY revenue DESC
  `).all() as Array<{ type: string; revenue: number; count: number }>;

  return rows.map((r) => ({ ...r, label: typeLabels[r.type] ?? r.type }));
}
