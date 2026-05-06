"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useCallback } from "react";
import {
  Users,
  ShoppingCart,
  Package,
  Truck,
  Wrench,
  MessageSquare,
  Gauge,
  Tractor,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const ALL_STORAGE_KEYS = [
  "perseus_onboarding_prefs",
  "dashboard_widget_config",
  "perseus_saved_widgets",
  "perseus_ai_usage",
  "perseus_ai_premium",
];

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/sales", label: "Sales & Invoices", icon: ShoppingCart },
  { href: "/inventory/parts", label: "Parts", icon: Package },
  { href: "/inventory/units", label: "Equipment", icon: Tractor },
  { href: "/service", label: "Service", icon: Wrench },
  { href: "/ask", label: "Ask AI", icon: MessageSquare },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [logoClicks, setLogoClicks] = useState(0);
  const [resetFlash, setResetFlash] = useState(false);

  const resetAll = useCallback(() => {
    ALL_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    setResetFlash(true);
    setTimeout(() => {
      setResetFlash(false);
      router.push("/dashboard");
      router.refresh();
    }, 800);
  }, [router]);

  function handleLogoClick() {
    const next = logoClicks + 1;
    setLogoClicks(next);
    if (next >= 5) {
      setLogoClicks(0);
      resetAll();
    }
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-60 bg-sidebar text-sidebar-foreground flex flex-col shadow-xl">
      {/* Logo — click 5× to reset */}
      <div className="px-5 py-5 border-b border-sidebar-border">
        <div
          className="flex items-center gap-3 group cursor-pointer select-none"
          onClick={handleLogoClick}
        >
          <div className={cn(
            "w-9 h-9 rounded-xl bg-sidebar-primary flex items-center justify-center shadow-lg transition-all duration-150 group-hover:scale-105",
            resetFlash && "animate-ping bg-emerald-500"
          )}>
            <Truck className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-bold text-sidebar-foreground leading-none tracking-tight">Perseus</p>
            <p className="text-[11px] text-sidebar-foreground/50 mt-0.5 tracking-wider uppercase">Analytics</p>
          </div>
          {/* Subtle progress dots — only visible when clicking */}
          {logoClicks > 0 && (
            <div className="ml-auto flex gap-0.5">
              {[1,2,3,4,5].map((n) => (
                <span
                  key={n}
                  className={cn(
                    "w-1 h-1 rounded-full transition-colors",
                    n <= logoClicks ? "bg-sidebar-primary" : "bg-sidebar-foreground/20"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                  : "text-sidebar-foreground/65 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
              )}
            >
              <div className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center transition-colors",
                isActive ? "bg-sidebar-primary text-sidebar-primary-foreground shadow" : "bg-sidebar-accent/0"
              )}>
                <item.icon className="w-4 h-4" />
              </div>
              {item.label}
              {isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-sidebar-border">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold text-sidebar-foreground/60 uppercase tracking-wider">Appearance</p>
          <ThemeToggle />
        </div>
        <div className="flex items-center justify-between mt-3">
          <p className="text-[10px] text-sidebar-foreground/30">Perseus Equipment &copy; 2026</p>
          {/* Hidden reset link — intentionally very faint */}
          <button
            onClick={resetAll}
            title="Reset demo to first-run state"
            className="flex items-center gap-1 text-[10px] text-sidebar-foreground/20 hover:text-sidebar-foreground/60 transition-colors"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Reset
          </button>
        </div>
      </div>
    </aside>
  );
}
