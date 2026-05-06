import { getDb } from "@/lib/db";
import { daysSince } from "@/lib/utils";

export interface CustomerRow {
  customerId: number;
  customerName: string;
  customerNo: string;
  totalRevenue: number;
  invoiceCount: number;
  lastPurchaseDate: string | null;
  invoicesLast12: number;
  invoicesPrev12: number;
  daysSinceLast: number;
}

export function getCustomerList(limit = 100, search?: string): CustomerRow[] {
  const db = getDb();
  const searchClause = search ? `AND ih.CustomerName LIKE '%${search.replace(/'/g, "''")}%'` : "";

  const rows = db.prepare(`
    SELECT
      ih.CustomerId as customerId,
      ih.CustomerName as customerName,
      ih.CustomerNo as customerNo,
      COALESCE(SUM(ih.TotalInvoice), 0) as totalRevenue,
      COUNT(*) as invoiceCount,
      MAX(ih.ActivityDate) as lastPurchaseDate,
      COALESCE(SUM(CASE WHEN ih.ActivityDate >= date('now','-12 months') THEN 1 ELSE 0 END), 0) as invoicesLast12,
      COALESCE(SUM(CASE WHEN ih.ActivityDate >= date('now','-24 months') AND ih.ActivityDate < date('now','-12 months') THEN 1 ELSE 0 END), 0) as invoicesPrev12
    FROM InvoiceHeader ih
    WHERE ih.Status IN ('finalized','archived')
      ${searchClause}
    GROUP BY ih.CustomerId, ih.CustomerName, ih.CustomerNo
    ORDER BY totalRevenue DESC
    LIMIT ?
  `).all(limit) as Array<{
    customerId: number;
    customerName: string;
    customerNo: string;
    totalRevenue: number;
    invoiceCount: number;
    lastPurchaseDate: string | null;
    invoicesLast12: number;
    invoicesPrev12: number;
  }>;

  return rows.map((r) => ({
    ...r,
    daysSinceLast: daysSince(r.lastPurchaseDate),
  }));
}

export interface CustomerProfile {
  customerId: number;
  customerName: string;
  customerNo: string;
  isActive: number;
  creditLimit: number;
  creditHoldFlag: number;
  address: string;
  contacts: ContactRow[];
  recentInvoices: InvoiceSummary[];
  topParts: TopPart[];
  totalRevenue: number;
  invoiceCount: number;
  lastPurchaseDate: string | null;
  invoicesLast12: number;
  invoicesPrev12: number;
}

export interface ContactRow {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
}

export interface InvoiceSummary {
  invoiceDocId: number;
  invoiceNo: string;
  activityDate: string;
  status: string;
  invoiceType: string;
  totalInvoice: number;
  salesPersonName: string | null;
}

export interface TopPart {
  partNo: string;
  description: string;
  qty: number;
  revenue: number;
}

export function getCustomerProfile(customerId: number): CustomerProfile | null {
  const db = getDb();

  const customer = db.prepare(`
    SELECT c.CustomerId, c.CustomerName, c.CustomerNo, c.IsActive,
           COALESCE(c.CredLimit, 0) as CredLimit,
           COALESCE(c.CreditHoldFlag, 0) as CreditHoldFlag,
           COALESCE(ca.Add1 || ', ' || ca.City || ', ' || ca.State, '') as address
    FROM Customer c
    LEFT JOIN CustomerAddress ca ON ca.CustomerId = c.CustomerId AND ca.MailingFlag = 1 AND ca.IsActive = 1
    WHERE c.CustomerId = ?
    LIMIT 1
  `).get(customerId) as {
    CustomerId: number; CustomerName: string; CustomerNo: string;
    IsActive: number; CredLimit: number; CreditHoldFlag: number; address: string;
  } | undefined;

  if (!customer) return null;

  const stats = db.prepare(`
    SELECT
      COALESCE(SUM(TotalInvoice), 0) as totalRevenue,
      COUNT(*) as invoiceCount,
      MAX(ActivityDate) as lastPurchaseDate,
      COALESCE(SUM(CASE WHEN ActivityDate >= date('now','-12 months') THEN 1 ELSE 0 END), 0) as invoicesLast12,
      COALESCE(SUM(CASE WHEN ActivityDate >= date('now','-24 months') AND ActivityDate < date('now','-12 months') THEN 1 ELSE 0 END), 0) as invoicesPrev12
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived') AND CustomerId = ?
  `).get(customerId) as {
    totalRevenue: number; invoiceCount: number; lastPurchaseDate: string | null;
    invoicesLast12: number; invoicesPrev12: number;
  };

  const contacts = db.prepare(`
    SELECT ct.FirstName, ct.LastName,
           ce.Addr as email,
           cp.Phone as phone
    FROM Contact ct
    LEFT JOIN CustomerEmail ce ON ce.ContactId = ct.ContactId AND ce.IsDefault = 1 AND ce.IsActive = 1
    LEFT JOIN CustomerPhone cp ON cp.ContactId = ct.ContactId AND cp.IsDefault = 1 AND cp.IsActive = 1
    WHERE ct.CustomerId = ? AND ct.IsActive = 1
    LIMIT 5
  `).all(customerId) as ContactRow[];

  const recentInvoices = db.prepare(`
    SELECT InvoiceDocId as invoiceDocId, InvoiceNo as invoiceNo,
           ActivityDate as activityDate, Status as status,
           InvoiceType as invoiceType, TotalInvoice as totalInvoice,
           SalesPersonName as salesPersonName
    FROM InvoiceHeader
    WHERE CustomerId = ? AND Status IN ('finalized','archived')
    ORDER BY ActivityDate DESC
    LIMIT 20
  `).all(customerId) as InvoiceSummary[];

  const topParts = db.prepare(`
    SELECT sp.PartNo as partNo,
           sp.Description as description,
           COALESCE(SUM(sp.Qty), 0) as qty,
           COALESCE(SUM(sp.NetExt), 0) as revenue
    FROM SalePart sp
    JOIN InvoiceDetail id ON id.ItemId = sp.ItemId
    JOIN InvoiceHeader ih ON ih.InvoiceDocId = id.InvoiceDocId
    WHERE ih.CustomerId = ? AND ih.Status IN ('finalized','archived')
    GROUP BY sp.PartNo, sp.Description
    ORDER BY revenue DESC
    LIMIT 10
  `).all(customerId) as TopPart[];

  return {
    customerId: customer.CustomerId,
    customerName: customer.CustomerName,
    customerNo: customer.CustomerNo,
    isActive: customer.IsActive,
    creditLimit: customer.CredLimit,
    creditHoldFlag: customer.CreditHoldFlag,
    address: customer.address,
    contacts,
    recentInvoices,
    topParts,
    totalRevenue: stats.totalRevenue,
    invoiceCount: stats.invoiceCount,
    lastPurchaseDate: stats.lastPurchaseDate,
    invoicesLast12: stats.invoicesLast12,
    invoicesPrev12: stats.invoicesPrev12,
  };
}
