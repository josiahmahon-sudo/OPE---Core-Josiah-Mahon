import { getDb } from "@/lib/db";

export interface WorkOrderRow {
  invoiceDocId: number;
  invoiceNo: string;
  customerName: string;
  status: string;
  wOStatus: string;
  techName: string | null;
  unitDescription: string | null;
  estimate: number;
  activityDate: string;
  daysOpen: number;
  pickupDate: string | null;
}

export function getOpenWorkOrders(limit = 100): WorkOrderRow[] {
  const db = getDb();

  const rows = db.prepare(`
    SELECT
      ih.InvoiceDocId as invoiceDocId,
      ih.InvoiceNo as invoiceNo,
      ih.CustomerName as customerName,
      ih.Status as status,
      COALESCE(ws.DisplayText,'Open') as wOStatus,
      COALESCE(au.FirstName || ' ' || au.LastName, '') as techName,
      COALESCE(ih.WOUnitDescription,'') as unitDescription,
      COALESCE(ih.WOEstimate,0) as estimate,
      ih.ActivityDate as activityDate,
      ih.WOPickupDate as pickupDate
    FROM InvoiceHeader ih
    LEFT JOIN SettingsWorkOrderStatus ws ON ws.WorkOrderStatusId = ih.WOStatusId
    LEFT JOIN AppUser au ON au.AppUserId = ih.WOTechId
    WHERE ih.InvoiceType = 'wo'
      AND ih.Status NOT IN ('finalized','archived','voided')
    ORDER BY ih.ActivityDate ASC
    LIMIT ?
  `).all(limit) as Array<Omit<WorkOrderRow, "daysOpen"> & { activityDate: string }>;

  return rows.map((r) => ({
    ...r,
    daysOpen: Math.floor((Date.now() - new Date(r.activityDate).getTime()) / 86_400_000),
  }));
}

export interface TechWorkload {
  techName: string;
  openOrders: number;
  totalHours: number;
}

export function getTechnicianWorkload(): TechWorkload[] {
  const db = getDb();
  return db.prepare(`
    SELECT
      COALESCE(au.FirstName || ' ' || au.LastName, 'Unassigned') as techName,
      COUNT(DISTINCT ih.InvoiceDocId) as openOrders,
      COALESCE(SUM(wip.ElapsedHours), 0) as totalHours
    FROM InvoiceHeader ih
    LEFT JOIN AppUser au ON au.AppUserId = ih.WOTechId
    LEFT JOIN InvoiceSegment seg ON seg.InvDocId = ih.InvoiceDocId AND seg.IsActive = 1
    LEFT JOIN WorkInProgress wip ON wip.SegmentId = seg.SegmentId AND wip.IsActive = 1
    WHERE ih.InvoiceType = 'wo'
      AND ih.Status NOT IN ('finalized','archived','voided')
    GROUP BY au.AppUserId, au.FirstName, au.LastName
    ORDER BY openOrders DESC
    LIMIT 15
  `).all() as TechWorkload[];
}

export interface WOStatusSummary {
  status: string;
  count: number;
}

export function getWOStatusSummary(): WOStatusSummary[] {
  const db = getDb();
  return db.prepare(`
    SELECT
      COALESCE(ws.DisplayText, ih.Status) as status,
      COUNT(*) as count
    FROM InvoiceHeader ih
    LEFT JOIN SettingsWorkOrderStatus ws ON ws.WorkOrderStatusId = ih.WOStatusId
    WHERE ih.InvoiceType = 'wo'
      AND ih.Status NOT IN ('finalized','archived','voided')
    GROUP BY ws.DisplayText
    ORDER BY count DESC
  `).all() as WOStatusSummary[];
}
