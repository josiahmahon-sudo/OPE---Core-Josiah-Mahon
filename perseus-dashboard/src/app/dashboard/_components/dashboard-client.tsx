"use client";

import { useState, useEffect, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";

import { OnboardingWizard, type OnboardingPrefs } from "@/components/onboarding-wizard";
import type { MonthlyRevenue, TopCustomer, InvoiceTypeBreakdown } from "@/lib/queries/revenue";
import type { AttentionItem } from "@/lib/queries/attention";
import type { DashboardKPIs } from "@/lib/queries/kpis";
import { RevenueChart } from "./revenue-chart";
import { InvoiceDonut } from "./donut-chart";
import { SavedWidgets } from "./saved-widgets";
import { DraggableWidget } from "@/components/draggable-widget";
import Link from "next/link";
import {
  TrendingUp, TrendingDown, Users, Wrench, Package, BarChart3,
  ShoppingCart, AlertTriangle, ChevronRight, ArrowUpRight,
  SlidersHorizontal, Check, Plus, RotateCcw,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import {
  loadWidgetConfig, saveWidgetConfig, WIDGET_META,
  DEFAULT_WIDGET_ORDER, DEFAULT_WIDGET_SIZES, type WidgetId, type WidgetSize,
} from "@/lib/widget-config";

const KPI_META: Record<string, { icon: React.ElementType; color: string; bg: string; darkBg: string }> = {
  ytd_revenue:      { icon: TrendingUp,   color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50",  darkBg: "dark:bg-indigo-950/50" },
  open_work_orders: { icon: Wrench,       color: "text-amber-600 dark:text-amber-400",   bg: "bg-amber-50",   darkBg: "dark:bg-amber-950/50" },
  active_customers: { icon: Users,        color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50", darkBg: "dark:bg-emerald-950/50" },
  inventory_value:  { icon: Package,      color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50",  darkBg: "dark:bg-violet-950/50" },
  avg_invoice:      { icon: BarChart3,    color: "text-sky-600 dark:text-sky-400",       bg: "bg-sky-50",     darkBg: "dark:bg-sky-950/50" },
  invoice_count:    { icon: ShoppingCart, color: "text-rose-600 dark:text-rose-400",     bg: "bg-rose-50",    darkBg: "dark:bg-rose-950/50" },
};

const SEVERITY_STYLES = {
  high:   "border-l-red-500 bg-red-50 dark:bg-red-950/30 dark:border-l-red-500",
  medium: "border-l-amber-500 bg-amber-50 dark:bg-amber-950/30 dark:border-l-amber-500",
  low:    "border-l-blue-400 bg-blue-50 dark:bg-blue-950/30 dark:border-l-blue-400",
};

interface Props {
  kpis: DashboardKPIs;
  revenueData: MonthlyRevenue[];
  topCustomers: TopCustomer[];
  invoiceTypes: InvoiceTypeBreakdown[];
  attentionItems: AttentionItem[];
}

export function DashboardClient({ kpis, revenueData, topCustomers, invoiceTypes, attentionItems }: Props) {
  const [prefs, setPrefs] = useState<OnboardingPrefs | null>(null);
  const [onboardingKey, setOnboardingKey] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [widgetOrder, setWidgetOrder] = useState<WidgetId[]>(DEFAULT_WIDGET_ORDER);
  const [hiddenWidgets, setHiddenWidgets] = useState<WidgetId[]>([]);
  const [widgetSizes, setWidgetSizes] = useState<Partial<Record<WidgetId, WidgetSize>>>({});
  const [configLoaded, setConfigLoaded] = useState(false);

  useEffect(() => {
    const cfg = loadWidgetConfig();
    setWidgetOrder(cfg.order);
    setHiddenWidgets(cfg.hidden);
    setWidgetSizes(cfg.sizes ?? {});
    setConfigLoaded(true);
  }, []);

  const persist = useCallback((order: WidgetId[], hidden: WidgetId[], sizes: Partial<Record<WidgetId, WidgetSize>>) => {
    saveWidgetConfig({ order, hidden, sizes });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = visibleWidgets.indexOf(active.id as WidgetId);
    const newIndex = visibleWidgets.indexOf(over.id as WidgetId);
    const newVisible = arrayMove(visibleWidgets, oldIndex, newIndex);
    const newOrder = [
      ...newVisible,
      ...widgetOrder.filter((id) => !newVisible.includes(id)),
    ];
    setWidgetOrder(newOrder);
    persist(newOrder, hiddenWidgets, widgetSizes);
  }

  function handleRemove(id: WidgetId) {
    const newHidden = [...hiddenWidgets, id];
    setHiddenWidgets(newHidden);
    persist(widgetOrder, newHidden, widgetSizes);
  }

  function handleAdd(id: WidgetId) {
    const newHidden = hiddenWidgets.filter((h) => h !== id);
    setHiddenWidgets(newHidden);
    persist(widgetOrder, newHidden, widgetSizes);
  }

  function handleResize(id: WidgetId, size: WidgetSize) {
    const newSizes = { ...widgetSizes, [id]: size };
    setWidgetSizes(newSizes);
    persist(widgetOrder, hiddenWidgets, newSizes);
  }

  function getSize(id: WidgetId): WidgetSize {
    return widgetSizes[id] ?? DEFAULT_WIDGET_SIZES[id];
  }

  const selectedKpis = prefs?.topKpis ?? ["ytd_revenue", "open_work_orders", "active_customers"];
  const visibleWidgets = widgetOrder.filter((id) => !hiddenWidgets.includes(id));

  const kpiLinks: Record<string, string> = {
    ytd_revenue: "/sales", open_work_orders: "/service",
    active_customers: "/customers", inventory_value: "/inventory",
    avg_invoice: "/sales", invoice_count: "/sales",
  };

  const kpiData: Record<string, { label: string; value: string; sub?: string; trend?: number }> = {
    ytd_revenue:      { label: "Year-to-Date Revenue",    value: formatCurrency(kpis.ytdRevenue),       sub: `${kpis.ytdRevenueGrowth >= 0 ? "+" : ""}${kpis.ytdRevenueGrowth.toFixed(1)}% vs last year`, trend: kpis.ytdRevenueGrowth },
    open_work_orders: { label: "Open Work Orders",        value: kpis.openWorkOrders.toLocaleString(),  sub: "Currently in shop" },
    active_customers: { label: "Active Customers",        value: kpis.activeCustomers.toLocaleString(), sub: "Unique buyers this year" },
    inventory_value:  { label: "In-Stock Value",          value: formatCurrency(kpis.inStockValue),     sub: `${kpis.inStockUnits} units on lot` },
    avg_invoice:      { label: "Average Invoice Value",   value: formatCurrency(kpis.avgInvoiceValue),  sub: "This year" },
    invoice_count:    { label: "Total Invoices This Year",value: kpis.ytdInvoiceCount.toLocaleString(), sub: "Finalized & archived" },
  };

  // --- Individual widget renderers ---

  function renderNeedsAttention() {
    return (
      <div className="bg-card rounded-2xl border border-border p-6 card-shadow">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <h3 className="text-base font-bold text-foreground">Needs Attention</h3>
        </div>

        {attentionItems.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm font-medium text-foreground">All clear</p>
            <p className="text-xs text-muted-foreground mt-1">No urgent issues found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {attentionItems.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "block border-l-4 rounded-r-xl px-3.5 py-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md",
                  SEVERITY_STYLES[item.severity]
                )}
              >
                <p className="text-xs font-semibold text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">{item.description}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderRevenueChart() {
    return (
      <div className="bg-card rounded-2xl border border-border p-6 card-shadow">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-foreground">Revenue by Month</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Last 18 months · stacked by invoice type</p>
          </div>
          <Link href="/sales" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            View all <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <RevenueChart data={revenueData} />
        <p className="text-center text-xs text-muted-foreground/50 mt-2">Click any bar to view that month&apos;s invoices</p>
      </div>
    );
  }

  function renderRevenueMix() {
    return (
      <div className="bg-card rounded-2xl border border-border p-6 card-shadow">
        <h3 className="text-base font-bold text-foreground mb-0.5">Revenue Mix</h3>
        <p className="text-xs text-muted-foreground mb-3">Year to date by type</p>
        <div className="max-w-sm mx-auto">
          <InvoiceDonut data={invoiceTypes} />
        </div>
        <p className="text-center text-xs text-muted-foreground/50 mt-1">Click a segment to filter invoices by type</p>
      </div>
    );
  }

  function renderTopCustomers() {
    return (
      <div className="bg-card rounded-2xl border border-border p-6 card-shadow">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-foreground">Top Customers</h3>
            <p className="text-xs text-muted-foreground mt-0.5">By revenue this year</p>
          </div>
          <Link href="/customers" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            View all <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
          {topCustomers.map((c, i) => (
            <Link
              key={c.customerId}
              href={`/customers/${c.customerId}`}
              className="flex items-center gap-4 px-3 py-3 rounded-xl hover:bg-accent transition-all duration-150 group"
            >
              <span className="w-6 text-center text-xs font-bold text-muted-foreground/60 tabular-nums">{i + 1}</span>
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-primary">{c.customerName.charAt(0)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">{c.customerName}</p>
                <p className="text-xs text-muted-foreground">{c.invoiceCount.toLocaleString()} invoices</p>
              </div>
              <span className="text-sm font-bold text-foreground tabular-nums">{formatCurrency(c.revenue)}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  function renderSavedWidgets() {
    return <SavedWidgets />;
  }

  const WIDGET_RENDERERS: Record<WidgetId, () => React.ReactNode> = {
    needs_attention: renderNeedsAttention,
    revenue_chart:   renderRevenueChart,
    revenue_mix:     renderRevenueMix,
    top_customers:   renderTopCustomers,
    saved_widgets:   renderSavedWidgets,
  };

  if (!configLoaded) return null;

  return (
    <>
      <OnboardingWizard key={onboardingKey} onComplete={setPrefs} />

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-5 mb-7">
        {selectedKpis.slice(0, 3).map((kpiId) => {
          const kpi = kpiData[kpiId];
          if (!kpi) return null;
          const meta = KPI_META[kpiId] ?? KPI_META["avg_invoice"];
          const Icon = meta.icon;
          const href = kpiLinks[kpiId] ?? "/dashboard";
          return (
            <Link
              key={kpiId}
              href={href}
              className="bg-card rounded-2xl border border-border p-6 card-shadow stat-card-hover group block"
            >
              <div className="flex items-start justify-between mb-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{kpi.label}</p>
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110", meta.bg, meta.darkBg)}>
                  <Icon className={cn("w-4.5 h-4.5", meta.color)} />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">{kpi.value}</p>
              {kpi.sub && (
                <p className={cn(
                  "text-xs mt-2 flex items-center gap-1",
                  kpi.trend !== undefined
                    ? kpi.trend >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"
                    : "text-muted-foreground"
                )}>
                  {kpi.trend !== undefined && (kpi.trend >= 0
                    ? <TrendingUp className="w-3 h-3" />
                    : <TrendingDown className="w-3 h-3" />
                  )}
                  {kpi.sub}
                </p>
              )}
              <p className="text-xs text-primary/50 mt-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                View details <ChevronRight className="w-3 h-3" />
              </p>
            </Link>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-muted-foreground">
          {visibleWidgets.length} of {Object.keys(WIDGET_META).length} widgets shown
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              localStorage.removeItem("perseus_onboarding_prefs");
              setPrefs(null);
              setOnboardingKey((k) => k + 1);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all"
            title="Re-run the setup wizard to change your KPI preferences"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Setup
          </button>
          <button
            onClick={() => setEditMode((e) => !e)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all",
              editMode
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
            )}
          >
            {editMode
              ? <><Check className="w-3.5 h-3.5" /> Done</>
              : <><SlidersHorizontal className="w-3.5 h-3.5" /> Customize</>
            }
          </button>
        </div>
      </div>

      {/* Hidden widgets — add back panel (edit mode only) */}
      {editMode && hiddenWidgets.length > 0 && (
        <div className="mb-5 p-4 rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5">
          <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Hidden widgets — click to restore</p>
          <div className="flex flex-wrap gap-2">
            {hiddenWidgets.map((id) => (
              <button
                key={id}
                onClick={() => handleAdd(id)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card border border-border text-sm font-medium text-muted-foreground hover:text-primary hover:border-primary/40 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                {WIDGET_META[id].label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sortable widget grid */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        modifiers={[restrictToWindowEdges]}
      >
        <SortableContext items={visibleWidgets} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 gap-5">
            {visibleWidgets.map((id) => (
              <DraggableWidget
                key={id}
                id={id}
                size={getSize(id)}
                editMode={editMode}
                onRemove={handleRemove}
                onResize={handleResize}
              >
                {WIDGET_RENDERERS[id]()}
              </DraggableWidget>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Empty state */}
      {visibleWidgets.length === 0 && (
        <div className="text-center py-16 border-2 border-dashed border-border rounded-2xl">
          <SlidersHorizontal className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm font-medium text-muted-foreground">All widgets are hidden</p>
          <p className="text-xs text-muted-foreground/60 mt-1 mb-4">Click &quot;Customize&quot; to restore them</p>
          <button
            onClick={() => { setEditMode(true); }}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold"
          >
            Restore widgets
          </button>
        </div>
      )}
    </>
  );
}
