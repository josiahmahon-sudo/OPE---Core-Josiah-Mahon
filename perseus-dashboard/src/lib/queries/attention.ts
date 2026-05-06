import { getDb } from "@/lib/db";

export interface AttentionItem {
  id: string;
  category: "service" | "inventory" | "customer" | "payment";
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  count: number;
  href: string;
}

export function getAttentionItems(): AttentionItem[] {
  const db = getDb();
  const items: AttentionItem[] = [];

  // Work orders open > 14 days
  const oldWOs = db.prepare(`
    SELECT COUNT(*) as cnt FROM InvoiceHeader
    WHERE InvoiceType = 'wo' AND Status NOT IN ('finalized','archived','voided')
      AND ActivityDate <= date('now', '-14 days')
  `).get() as { cnt: number };

  if (oldWOs.cnt > 0) {
    items.push({
      id: "old-wo",
      category: "service",
      severity: oldWOs.cnt > 20 ? "high" : "medium",
      title: `${oldWOs.cnt} work order${oldWOs.cnt > 1 ? "s" : ""} open over 14 days`,
      description: "These jobs may be stalled. Review and update status or assign a technician.",
      count: oldWOs.cnt,
      href: "/service",
    });
  }

  // Units on lot > 90 days
  const agingUnits = db.prepare(`
    SELECT COUNT(*) as cnt FROM UnitBase
    WHERE TRIM(StockStatus) = 'instock' AND IsActive = 1
      AND DateReceived <= date('now', '-90 days')
  `).get() as { cnt: number };

  if (agingUnits.cnt > 0) {
    items.push({
      id: "aging-units",
      category: "inventory",
      severity: agingUnits.cnt > 5 ? "high" : "medium",
      title: `${agingUnits.cnt} unit${agingUnits.cnt > 1 ? "s" : ""} in stock over 90 days`,
      description: "Aging inventory ties up capital. Consider pricing adjustments or promotions.",
      count: agingUnits.cnt,
      href: "/inventory/units",
    });
  }

  // Customers not purchased in 6+ months (but purchased in last 2 years)
  const atRiskCustomers = db.prepare(`
    SELECT COUNT(DISTINCT CustomerId) as cnt
    FROM InvoiceHeader
    WHERE Status IN ('finalized','archived')
    GROUP BY CustomerId
    HAVING MAX(ActivityDate) <= date('now', '-180 days')
       AND MAX(ActivityDate) >= date('now', '-2 years')
  `).get() as { cnt: number } | undefined;
  // Recount properly
  const atRiskCount = db.prepare(`
    SELECT COUNT(*) as cnt FROM (
      SELECT CustomerId
      FROM InvoiceHeader
      WHERE Status IN ('finalized','archived')
      GROUP BY CustomerId
      HAVING MAX(ActivityDate) <= date('now', '-180 days')
         AND MAX(ActivityDate) >= date('now', '-2 years')
    )
  `).get() as { cnt: number };

  if (atRiskCount.cnt > 0) {
    items.push({
      id: "at-risk-customers",
      category: "customer",
      severity: "medium",
      title: `${atRiskCount.cnt} customer${atRiskCount.cnt > 1 ? "s" : ""} haven't ordered in 6+ months`,
      description: "Recent customers who've gone quiet. A quick outreach call could bring them back.",
      count: atRiskCount.cnt,
      href: "/customers",
    });
  }

  // Customers with no email on file
  const noEmail = db.prepare(`
    SELECT COUNT(DISTINCT c.CustomerId) as cnt
    FROM Customer c
    WHERE c.IsActive = 1
      AND NOT EXISTS (
        SELECT 1 FROM Contact ct
        JOIN CustomerEmail ce ON ce.ContactId = ct.ContactId AND ce.IsActive = 1
        WHERE ct.CustomerId = c.CustomerId AND ct.IsActive = 1
      )
  `).get() as { cnt: number };

  if (noEmail.cnt > 0) {
    items.push({
      id: "no-email",
      category: "customer",
      severity: "low",
      title: `${noEmail.cnt} active customer${noEmail.cnt > 1 ? "s" : ""} have no email address`,
      description: "Missing contact info limits your ability to send invoices and promotions digitally.",
      count: noEmail.cnt,
      href: "/customers",
    });
  }

  // Work orders with estimate but no tech assigned
  const unassigned = db.prepare(`
    SELECT COUNT(*) as cnt FROM InvoiceHeader
    WHERE InvoiceType = 'wo'
      AND Status NOT IN ('finalized','archived','voided')
      AND (WOTechId IS NULL OR WOTechId = 0)
  `).get() as { cnt: number };

  if (unassigned.cnt > 0) {
    items.push({
      id: "unassigned-wo",
      category: "service",
      severity: "medium",
      title: `${unassigned.cnt} work order${unassigned.cnt > 1 ? "s" : ""} have no technician assigned`,
      description: "Unassigned work orders can fall through the cracks. Assign a tech to keep things moving.",
      count: unassigned.cnt,
      href: "/service",
    });
  }

  // Sort: high first, then medium, then low
  const order = { high: 0, medium: 1, low: 2 };
  items.sort((a, b) => order[a.severity] - order[b.severity]);

  return items;
}
