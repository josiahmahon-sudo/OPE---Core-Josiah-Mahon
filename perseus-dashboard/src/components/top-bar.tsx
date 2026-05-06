"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  customers: "Customers",
  sales: "Sales & Invoices",
  service: "Service",
  ask: "Ask AI",
  inventory: "Inventory",
  parts: "Parts",
  units: "Equipment",
};

export function TopBar() {
  const pathname = usePathname();

  const segments = pathname.split("/").filter(Boolean);

  const crumbs = segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/");
    const isId = /^\d+$/.test(seg);
    const label = isId ? `#${seg}` : (ROUTE_LABELS[seg] ?? seg);
    return { href, label, isId };
  });

  const pageTitle = crumbs.length > 0
    ? crumbs[crumbs.length - 1].label
    : "Dashboard";

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-border bg-background/80 backdrop-blur-md flex items-center justify-between px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm">
        {crumbs.length === 0 ? (
          <span className="font-semibold text-foreground">Dashboard</span>
        ) : (
          crumbs.map((crumb, i) => (
            <span key={crumb.href} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
              {i === crumbs.length - 1 ? (
                <span className="font-semibold text-foreground">{crumb.label}</span>
              ) : (
                <Link
                  href={crumb.href}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          ))
        )}
      </nav>

      {/* Right side */}
      <span className="text-xs text-muted-foreground hidden sm:block">
        Perseus Equipment
      </span>
    </header>
  );
}
