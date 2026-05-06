import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatCurrencyFull(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function daysSince(dateStr: string | null): number {
  if (!dateStr) return 9999;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 9999;
  return Math.floor((Date.now() - d.getTime()) / 86_400_000);
}

export function computeHealthScore(params: {
  daysSinceLastPurchase: number;
  invoicesLast12Months: number;
  invoicesPrev12Months: number;
}): { score: number; label: "Healthy" | "Watch" | "At Risk"; color: string } {
  const { daysSinceLastPurchase, invoicesLast12Months, invoicesPrev12Months } = params;

  // Recency: 0-40 pts
  let recency = 0;
  if (daysSinceLastPurchase < 30) recency = 40;
  else if (daysSinceLastPurchase < 90) recency = 30;
  else if (daysSinceLastPurchase < 180) recency = 20;
  else if (daysSinceLastPurchase < 365) recency = 10;

  // Frequency: 0-30 pts
  let frequency = 0;
  if (invoicesLast12Months >= 10) frequency = 30;
  else if (invoicesLast12Months >= 5) frequency = 22;
  else if (invoicesLast12Months >= 2) frequency = 14;
  else if (invoicesLast12Months >= 1) frequency = 7;

  // Value trend: 0-30 pts
  let trend = 0;
  if (invoicesPrev12Months === 0 && invoicesLast12Months > 0) trend = 30;
  else if (invoicesPrev12Months === 0) trend = 0;
  else {
    const ratio = invoicesLast12Months / invoicesPrev12Months;
    if (ratio >= 1.2) trend = 30;
    else if (ratio >= 0.8) trend = 20;
    else if (ratio >= 0.5) trend = 10;
  }

  const score = recency + frequency + trend;

  if (score >= 60) return { score, label: "Healthy", color: "text-green-600" };
  if (score >= 30) return { score, label: "Watch", color: "text-amber-600" };
  return { score, label: "At Risk", color: "text-red-600" };
}
