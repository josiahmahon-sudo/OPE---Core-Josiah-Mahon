import { getDb } from "@/lib/db";

export interface TopPart {
  partId: number;
  partNo: string;
  description: string;
  mfgCode: string;
  totalQty: number;
  totalRevenue: number;
  avgCost: number;
  estimatedMargin: number;
  invoiceCount: number;
}

export function getTopParts(limit = 50): TopPart[] {
  const db = getDb();
  return db.prepare(`
    SELECT
      sp.PartId as partId,
      sp.PartNo as partNo,
      sp.Description as description,
      COALESCE(sp.MfgCode,'') as mfgCode,
      COALESCE(SUM(sp.Qty), 0) as totalQty,
      COALESCE(SUM(sp.NetExt), 0) as totalRevenue,
      COALESCE(AVG(NULLIF(sp.AvgCost,0)), 0) as avgCost,
      COALESCE(SUM(sp.NetExt) - SUM(sp.Qty * COALESCE(NULLIF(sp.AvgCost,0),0)), 0) as estimatedMargin,
      COUNT(DISTINCT id.InvoiceDocId) as invoiceCount
    FROM SalePart sp
    JOIN InvoiceDetail id ON id.ItemId = sp.ItemId
    JOIN InvoiceHeader ih ON ih.InvoiceDocId = id.InvoiceDocId
    WHERE ih.Status IN ('finalized','archived')
    GROUP BY sp.PartNo, sp.Description, sp.MfgCode, sp.PartId
    ORDER BY totalRevenue DESC
    LIMIT ?
  `).all(limit) as TopPart[];
}

export interface ManufacturerRevenue {
  mfgCode: string;
  mfgName: string;
  revenue: number;
  qty: number;
}

export function getPartsByManufacturer(): ManufacturerRevenue[] {
  const db = getDb();
  return db.prepare(`
    SELECT
      COALESCE(sp.MfgCode,'Unknown') as mfgCode,
      COALESCE(pm.DisplayText, sp.MfgCode, 'Unknown') as mfgName,
      COALESCE(SUM(sp.NetExt), 0) as revenue,
      COALESCE(SUM(sp.Qty), 0) as qty
    FROM SalePart sp
    JOIN InvoiceDetail id ON id.ItemId = sp.ItemId
    JOIN InvoiceHeader ih ON ih.InvoiceDocId = id.InvoiceDocId
    LEFT JOIN PartMaster p ON p.PartId = sp.PartId
    LEFT JOIN PartManufacturer pm ON pm.MfgId = p.MfgId
    WHERE ih.Status IN ('finalized','archived')
    GROUP BY sp.MfgCode
    ORDER BY revenue DESC
    LIMIT 12
  `).all() as ManufacturerRevenue[];
}

export interface UnitStockRow {
  unitId: number;
  stockNo: string;
  make: string;
  model: string;
  year: number | null;
  category: string;
  condition: string;
  stockStatus: string;
  baseRetail: number;
  baseCost: number;
  dateReceived: string | null;
  daysOnLot: number;
  isNew: number;
}

export function getUnitInventory(params: {
  stockStatus?: string;
  limit?: number;
}): UnitStockRow[] {
  const db = getDb();
  const { stockStatus, limit = 200 } = params;

  const statusClause = stockStatus
    ? `AND TRIM(ub.StockStatus) = '${stockStatus.replace(/'/g, "''")}'`
    : "";

  const rows = db.prepare(`
    SELECT
      ub.UnitId as unitId,
      COALESCE(ub.StockNo,'') as stockNo,
      COALESCE(ub.Make,'') as make,
      COALESCE(ub.Model,'') as model,
      ub.Year as year,
      COALESCE(uc.DisplayText,'') as category,
      COALESCE(ucond.DisplayText,'') as condition,
      TRIM(ub.StockStatus) as stockStatus,
      COALESCE(ub.BaseRetail,0) as baseRetail,
      COALESCE(ub.BaseCost,0) as baseCost,
      ub.DateReceived as dateReceived
    FROM UnitBase ub
    LEFT JOIN UnitCategory uc ON uc.UnitCategoryId = ub.UnitCategoryId
    LEFT JOIN UnitCondition ucond ON ucond.UnitConditionId = ub.UnitConditionId
    WHERE ub.IsActive = 1 ${statusClause}
    ORDER BY ub.DateReceived ASC
    LIMIT ?
  `).all(limit) as Array<Omit<UnitStockRow, "daysOnLot" | "isNew"> & { dateReceived: string | null }>;

  return rows.map((r) => {
    const days = r.dateReceived
      ? Math.floor((Date.now() - new Date(r.dateReceived).getTime()) / 86_400_000)
      : 0;
    return { ...r, daysOnLot: days, isNew: r.condition?.toLowerCase().includes("new") ? 1 : 0 };
  });
}

export interface UnitStockSummary {
  status: string;
  label: string;
  count: number;
  totalRetail: number;
}

export function getUnitStockSummary(): UnitStockSummary[] {
  const db = getDb();
  const statusLabels: Record<string, string> = {
    instock: "In Stock",
    customer: "With Customer",
    expected: "On Order",
  };

  const rows = db.prepare(`
    SELECT TRIM(StockStatus) as status, COUNT(*) as count,
           COALESCE(SUM(BaseRetail),0) as totalRetail
    FROM UnitBase WHERE IsActive = 1
    GROUP BY TRIM(StockStatus)
    ORDER BY count DESC
  `).all() as Array<{ status: string; count: number; totalRetail: number }>;

  return rows.map((r) => ({ ...r, label: statusLabels[r.status] ?? r.status }));
}
