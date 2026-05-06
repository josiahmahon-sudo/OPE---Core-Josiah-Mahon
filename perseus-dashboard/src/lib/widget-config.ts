export type WidgetId =
  | "needs_attention"
  | "revenue_chart"
  | "revenue_mix"
  | "top_customers"
  | "saved_widgets";

export type WidgetSize = "full" | "half";

export interface WidgetMeta {
  id: WidgetId;
  label: string;
  description: string;
}

export const WIDGET_META: Record<WidgetId, WidgetMeta> = {
  needs_attention: {
    id: "needs_attention",
    label: "Needs Attention",
    description: "Alerts and items requiring immediate action",
  },
  revenue_chart: {
    id: "revenue_chart",
    label: "Revenue by Month",
    description: "Monthly revenue trend for the last 18 months",
  },
  revenue_mix: {
    id: "revenue_mix",
    label: "Revenue Mix",
    description: "Breakdown of revenue by invoice type (year to date)",
  },
  top_customers: {
    id: "top_customers",
    label: "Top Customers",
    description: "Highest-revenue customers this year",
  },
  saved_widgets: {
    id: "saved_widgets",
    label: "Saved AI Queries",
    description: "Charts and tables pinned from the Ask AI page",
  },
};

export const DEFAULT_WIDGET_ORDER: WidgetId[] = [
  "needs_attention",
  "revenue_chart",
  "revenue_mix",
  "top_customers",
  "saved_widgets",
];

// Default sizes — revenue_mix is naturally narrow, everything else full
export const DEFAULT_WIDGET_SIZES: Record<WidgetId, WidgetSize> = {
  needs_attention: "full",
  revenue_chart:   "full",
  revenue_mix:     "half",
  top_customers:   "full",
  saved_widgets:   "full",
};

const STORAGE_KEY = "dashboard_widget_config";

interface WidgetConfig {
  order: WidgetId[];
  hidden: WidgetId[];
  sizes: Partial<Record<WidgetId, WidgetSize>>;
}

export function loadWidgetConfig(): WidgetConfig {
  if (typeof window === "undefined") {
    return { order: DEFAULT_WIDGET_ORDER, hidden: [], sizes: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { order: DEFAULT_WIDGET_ORDER, hidden: [], sizes: {} };
    const parsed = JSON.parse(raw) as Partial<WidgetConfig>;
    const allIds = Object.keys(WIDGET_META) as WidgetId[];
    const order = [
      ...(parsed.order ?? DEFAULT_WIDGET_ORDER).filter((id) => allIds.includes(id)),
      ...allIds.filter(
        (id) =>
          !(parsed.order ?? []).includes(id) &&
          !(parsed.hidden ?? []).includes(id)
      ),
    ];
    return {
      order,
      hidden: (parsed.hidden ?? []).filter((id) => allIds.includes(id)),
      sizes: parsed.sizes ?? {},
    };
  } catch {
    return { order: DEFAULT_WIDGET_ORDER, hidden: [], sizes: {} };
  }
}

export function saveWidgetConfig(config: WidgetConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}
