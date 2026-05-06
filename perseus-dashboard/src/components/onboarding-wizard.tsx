"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  TrendingUp, Users, Wrench, Package, BarChart3, ShoppingCart,
  Clock, AlertTriangle, CheckCircle2, Star
} from "lucide-react";
import { cn } from "@/lib/utils";

const FOCUS_OPTIONS = [
  { id: "sales", label: "Sales Growth", description: "Track revenue trends, top customers, and invoice performance.", icon: TrendingUp },
  { id: "inventory", label: "Inventory Health", description: "Monitor stock levels, aging units, and parts availability.", icon: Package },
  { id: "service", label: "Service Efficiency", description: "Keep work orders moving, track technician workloads.", icon: Wrench },
  { id: "customers", label: "Customer Retention", description: "Spot at-risk customers and measure relationship health.", icon: Users },
];

const KPI_OPTIONS = [
  { id: "ytd_revenue", label: "Year-to-Date Revenue", description: "Total sales booked this year", icon: TrendingUp },
  { id: "open_work_orders", label: "Open Work Orders", description: "Jobs currently in the shop", icon: Wrench },
  { id: "active_customers", label: "Active Customers", description: "Unique buyers this year", icon: Users },
  { id: "inventory_value", label: "In-Stock Value", description: "Retail value of units on the lot", icon: Package },
  { id: "avg_invoice", label: "Average Invoice Value", description: "Typical deal size this year", icon: BarChart3 },
  { id: "invoice_count", label: "Total Invoices", description: "Number of sales transactions", icon: ShoppingCart },
  { id: "at_risk", label: "At-Risk Customers", description: "Customers who haven't bought in 6+ months", icon: AlertTriangle },
  { id: "aging_units", label: "Aging Inventory", description: "Units on lot over 90 days", icon: Clock },
];

export interface OnboardingPrefs {
  focus: string[];
  topKpis: string[];
  revenueTarget: number;
  completed: boolean;
}

const DEFAULT_PREFS: OnboardingPrefs = {
  focus: ["sales"],
  topKpis: ["ytd_revenue", "open_work_orders", "active_customers"],
  revenueTarget: 0,
  completed: false,
};

const STORAGE_KEY = "perseus_onboarding_prefs";

export function useOnboardingPrefs(): OnboardingPrefs {
  const [prefs, setPrefs] = useState<OnboardingPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try { setPrefs(JSON.parse(stored)); } catch {}
    }
  }, []);

  return prefs;
}

export function OnboardingWizard({ onComplete }: { onComplete: (prefs: OnboardingPrefs) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState<string[]>([]);
  const [topKpis, setTopKpis] = useState<string[]>([]);
  const [revenueTarget, setRevenueTarget] = useState(0);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) setOpen(true);
    else {
      try {
        const p = JSON.parse(stored) as OnboardingPrefs;
        if (p.completed) onComplete(p);
        else setOpen(true);
      } catch {
        setOpen(true);
      }
    }
  }, []);

  function toggleFocus(id: string) {
    setFocus((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleKpi(id: string) {
    setTopKpis((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }

  function finish() {
    const prefs: OnboardingPrefs = {
      focus: focus.length ? focus : ["sales"],
      topKpis: topKpis.length ? topKpis : ["ytd_revenue", "open_work_orders", "active_customers"],
      revenueTarget,
      completed: true,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    setOpen(false);
    onComplete(prefs);
  }

  return (
    <Dialog open={open}>
      <DialogContent className="max-w-lg p-0 overflow-hidden gap-0" showCloseButton={false}>
        <DialogTitle className="sr-only">Welcome to Perseus Analytics</DialogTitle>

        {/* Header */}
        <div className="bg-primary px-6 py-5 text-primary-foreground">
          <div className="flex items-center gap-2 mb-1">
            <Star className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
              Step {step + 1} of 3
            </span>
          </div>
          <h2 className="text-lg font-bold">
            {step === 0 && "Welcome to Perseus Analytics"}
            {step === 1 && "Pick your top KPIs"}
            {step === 2 && "Set a revenue target"}
          </h2>
          <p className="text-sm opacity-80 mt-1">
            {step === 0 && "Let's personalize your dashboard. What's your main focus?"}
            {step === 1 && "Choose up to 3 metrics you want front and center."}
            {step === 2 && "Optional: set a monthly revenue goal to track progress."}
          </p>
        </div>

        {/* Step progress bar */}
        <div className="h-1 bg-border">
          <div
            className="h-1 bg-primary transition-all"
            style={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>

        <div className="px-6 py-5">
          {/* Step 0: Focus */}
          {step === 0 && (
            <div className="grid grid-cols-2 gap-3">
              {FOCUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => toggleFocus(opt.id)}
                  className={cn(
                    "text-left p-4 rounded-lg border-2 transition-all",
                    focus.includes(opt.id)
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <opt.icon className={cn("w-4 h-4", focus.includes(opt.id) ? "text-primary" : "text-muted-foreground")} />
                    <span className="text-sm font-semibold">{opt.label}</span>
                    {focus.includes(opt.id) && <CheckCircle2 className="w-3.5 h-3.5 text-primary ml-auto" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{opt.description}</p>
                </button>
              ))}
            </div>
          )}

          {/* Step 1: KPIs */}
          {step === 1 && (
            <div>
              <p className="text-xs text-muted-foreground mb-3">Selected {topKpis.length}/3</p>
              <div className="grid grid-cols-2 gap-2">
                {KPI_OPTIONS.map((opt) => {
                  const selected = topKpis.includes(opt.id);
                  const disabled = !selected && topKpis.length >= 3;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => toggleKpi(opt.id)}
                      disabled={disabled}
                      className={cn(
                        "text-left p-3 rounded-lg border-2 transition-all",
                        selected ? "border-primary bg-primary/5" : "border-border",
                        disabled ? "opacity-40 cursor-not-allowed" : "hover:border-primary/40"
                      )}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <opt.icon className={cn("w-3.5 h-3.5", selected ? "text-primary" : "text-muted-foreground")} />
                        <span className="text-xs font-semibold">{opt.label}</span>
                        {selected && <CheckCircle2 className="w-3 h-3 text-primary ml-auto" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{opt.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Target */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Monthly Revenue Target</label>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                  We'll show a progress bar on your dashboard. Leave at 0 to skip.
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground">$</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={revenueTarget || ""}
                    onChange={(e) => setRevenueTarget(Number(e.target.value))}
                    placeholder="e.g. 500000"
                    className="flex-1 px-3 py-2 rounded-md border border-input text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground bg-muted p-3 rounded-md">
                Your preferences are stored locally in your browser and can be changed at any time.
              </p>
            </div>
          )}
        </div>

        <div className="px-6 pb-5 flex justify-between">
          <Button variant="outline" size="sm" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </Button>
          {step < 2 ? (
            <Button size="sm" onClick={() => setStep((s) => s + 1)} disabled={step === 0 && focus.length === 0}>
              Continue
            </Button>
          ) : (
            <Button size="sm" onClick={finish}>
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              Set up my dashboard
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
