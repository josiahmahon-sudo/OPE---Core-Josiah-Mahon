import { getDb } from "@/lib/db";

export interface InvoiceListItem {
  invoiceDocId: number;
  invoiceNo: string;
  activityDate: string;
  customerName: string;
  customerNo: string;
  status: string;
  invoiceType: string;
  totalInvoice: number;
  salesPersonName: string | null;
}

export function getInvoiceList(params: {
  limit?: number;
  offset?: number;
  search?: string;
  status?: string;
  invoiceType?: string;
  yearMonth?: string;
}): { rows: InvoiceListItem[]; total: number } {
  const db = getDb();
  const { limit = 50, offset = 0, search, status, invoiceType, yearMonth } = params;

  const conditions: string[] = ["Status IN ('finalized','archived')"];

  if (search) {
    const s = search.replace(/'/g, "''");
    conditions.push(`(CustomerName LIKE '%${s}%' OR InvoiceNo LIKE '%${s}%' OR CustomerNo LIKE '%${s}%')`);
  }
  if (status) conditions.push(`Status = '${status.replace(/'/g, "''")}'`);
  if (invoiceType) conditions.push(`InvoiceType = '${invoiceType.replace(/'/g, "''")}'`);
  if (yearMonth) conditions.push(`strftime('%Y-%m', ActivityDate) = '${yearMonth.replace(/'/g, "''")}'`);

  const where = `WHERE ${conditions.join(" AND ")}`;

  const total = (db.prepare(`SELECT COUNT(*) as cnt FROM InvoiceHeader ${where}`).get() as { cnt: number }).cnt;

  const rows = db.prepare(`
    SELECT InvoiceDocId as invoiceDocId, InvoiceNo as invoiceNo,
           ActivityDate as activityDate, CustomerName as customerName,
           CustomerNo as customerNo, Status as status,
           InvoiceType as invoiceType, TotalInvoice as totalInvoice,
           SalesPersonName as salesPersonName
    FROM InvoiceHeader
    ${where}
    ORDER BY ActivityDate DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset) as InvoiceListItem[];

  return { rows, total };
}

export interface InvoiceDetail {
  invoiceDocId: number;
  invoiceNo: string;
  activityDate: string;
  customerName: string;
  customerNo: string;
  customerId: number;
  billingAdd1: string;
  billingCity: string;
  billingState: string;
  status: string;
  invoiceType: string;
  totalInvoice: number;
  salesPersonName: string | null;
  discountAmt: number;
  poRefNo: string | null;
  lineItems: LineItem[];
  miscCharges: MiscCharge[];
  taxTotal: number;
}

export interface LineItem {
  itemId: number;
  itemType: string;
  lineNo: number;
  displayText: string;
  description: string;
  qty: number;
  price: number;
  netExt: number;
}

export interface MiscCharge {
  description: string;
  qty: number;
  price: number;
  netExt: number;
}

export function getInvoiceDetail(invoiceDocId: number): InvoiceDetail | null {
  const db = getDb();

  const header = db.prepare(`
    SELECT InvoiceDocId, InvoiceNo, ActivityDate, CustomerName, CustomerNo, CustomerId,
           COALESCE(BillingAdd1,'') as BillingAdd1, COALESCE(BillingCity,'') as BillingCity,
           COALESCE(BillingState,'') as BillingState,
           Status, InvoiceType, TotalInvoice,
           COALESCE(SalesPersonName,'') as SalesPersonName,
           COALESCE(DiscountAmt,0) as DiscountAmt,
           PORefNo
    FROM InvoiceHeader WHERE InvoiceDocId = ?
  `).get(invoiceDocId) as {
    InvoiceDocId: number; InvoiceNo: string; ActivityDate: string;
    CustomerName: string; CustomerNo: string; CustomerId: number;
    BillingAdd1: string; BillingCity: string; BillingState: string;
    Status: string; InvoiceType: string; TotalInvoice: number;
    SalesPersonName: string; DiscountAmt: number; PORefNo: string | null;
  } | undefined;

  if (!header) return null;

  const lineItems = db.prepare(`
    SELECT ItemId as itemId, ItemType as itemType, LineNo as lineNo,
           COALESCE(DisplayText,'') as displayText,
           COALESCE(Description,'') as description,
           COALESCE(Qty,0) as qty, COALESCE(Price,0) as price,
           COALESCE(NetExt,0) as netExt
    FROM InvoiceDetail
    WHERE InvoiceDocId = ? AND IsActive = 1
    ORDER BY LineNo
  `).all(invoiceDocId) as LineItem[];

  const miscCharges = db.prepare(`
    SELECT mc.Description as description, COALESCE(mc.Qty,0) as qty,
           COALESCE(mc.Price,0) as price, COALESCE(mc.NetExt,0) as netExt
    FROM InvoiceMiscellaneousCharge mc
    JOIN InvoiceDetail id ON id.ItemId = mc.ItemId
    WHERE id.InvoiceDocId = ?
    ORDER BY mc.MiscChargeDetailId
  `).all(invoiceDocId) as MiscCharge[];

  const taxRow = db.prepare(`
    SELECT COALESCE(SUM(TotalTax),0) as taxTotal
    FROM SalesTax WHERE InvoiceDocId = ?
  `).get(invoiceDocId) as { taxTotal: number };

  return {
    invoiceDocId: header.InvoiceDocId,
    invoiceNo: header.InvoiceNo,
    activityDate: header.ActivityDate,
    customerName: header.CustomerName,
    customerNo: header.CustomerNo,
    customerId: header.CustomerId,
    billingAdd1: header.BillingAdd1,
    billingCity: header.BillingCity,
    billingState: header.BillingState,
    status: header.Status,
    invoiceType: header.InvoiceType,
    totalInvoice: header.TotalInvoice,
    salesPersonName: header.SalesPersonName || null,
    discountAmt: header.DiscountAmt,
    poRefNo: header.PORefNo,
    lineItems,
    miscCharges,
    taxTotal: taxRow.taxTotal,
  };
}
