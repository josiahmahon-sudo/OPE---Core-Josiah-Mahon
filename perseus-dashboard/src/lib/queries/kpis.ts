import { getDb } from "@/lib/db";

export interface DashboardKPIs {
  ytdRevenue: number;
  ytdRevenueGrowth: number;
  openWorkOrders: number;
  activeCustomers: number;
  inStockUnits: number;
  inStockValue: number;
  avgInvoiceValue: number;
  ytdInvoiceCount: number;
}

export function getDashboardKPIs(): DashboardKPIs {
  const db = getDb();

  const currentYear = new Date().getFullYear();
  const prevYear = currentYear - 1;

  const ytd = db.prepare(`
    SELECT COUNT(*) as cnt, COALESCE(SUM(TotalInvoice), 0) as revenue
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND strftime('%Y', ActivityDate) = ?
  `).get(String(currentYear)) as { cnt: number; revenue: number };

  const ytdPrev = db.prepare(`
    SELECT COALESCE(SUM(TotalInvoice), 0) as revenue
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND strftime('%Y', ActivityDate) = ?
  `).get(String(prevYear)) as { revenue: number };

  const ytdGrowth = ytdPrev.revenue > 0
    ? ((ytd.revenue - ytdPrev.revenue) / ytdPrev.revenue) * 100
    : 0;

  const openWOs = db.prepare(`
    SELECT COUNT(*) as cnt
    FROM InvoiceHeader
    WHERE InvoiceType = 'wo'
      AND Status NOT IN ('finalized','archived','voided')
  `).get() as { cnt: number };

  const activeCustomers = db.prepare(`
    SELECT COUNT(DISTINCT CustomerId) as cnt
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND strftime('%Y', ActivityDate) = ?
  `).get(String(currentYear)) as { cnt: number };

  const inStock = db.prepare(`
    SELECT COUNT(*) as cnt, COALESCE(SUM(BaseRetail), 0) as value
    FROM UnitBase
    WHERE TRIM(StockStatus) = 'instock' AND IsActive = 1
  `).get() as { cnt: number; value: number };

  const avgInvoice = db.prepare(`
    SELECT COALESCE(AVG(TotalInvoice), 0) as avg
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
      AND strftime('%Y', ActivityDate) = ?
      AND TotalInvoice > 0
  `).get(String(currentYear)) as { avg: number };

  return {
    ytdRevenue: ytd.revenue,
    ytdRevenueGrowth: ytdGrowth,
    openWorkOrders: openWOs.cnt,
    activeCustomers: activeCustomers.cnt,
    inStockUnits: inStock.cnt,
    inStockValue: inStock.value,
    avgInvoiceValue: avgInvoice.avg,
    ytdInvoiceCount: ytd.cnt,
  };
}
