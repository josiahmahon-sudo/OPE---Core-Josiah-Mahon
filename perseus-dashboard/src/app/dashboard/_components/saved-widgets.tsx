"use client";

import { useEffect, useState } from "react";
import { getSavedWidgets, removeWidget, type SavedWidget } from "@/lib/chart-utils";
import { SmartChart } from "@/components/smart-chart";
import { Sparkles, X, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export function SavedWidgets() {
  const [widgets, setWidgets] = useState<SavedWidget[]>([]);

  useEffect(() => {
    setWidgets(getSavedWidgets());
    // Listen for storage changes (in case user saves from another tab)
    const onStorage = () => setWidgets(getSavedWidgets());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function handleRemove(id: string) {
    removeWidget(id);
    setWidgets(getSavedWidgets());
  }

  if (widgets.length === 0) {
    return (
      <div className="bg-card rounded-2xl border border-dashed border-border p-8 text-center">
        <LayoutDashboard className="w-7 h-7 text-muted-foreground/30 mx-auto mb-2" />
        <p className="text-sm font-medium text-muted-foreground">No saved AI queries yet</p>
        <p className="text-xs text-muted-foreground/60 mt-1 mb-3">Ask a question and pin the results to see them here</p>
        <Link href="/ask" className="text-xs font-semibold text-primary hover:underline">Go to Ask AI →</Link>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl border border-border card-shadow p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
          <LayoutDashboard className="w-3.5 h-3.5 text-primary" />
        </div>
        <h2 className="text-base font-bold text-foreground">Pinned AI Insights</h2>
        <Link href="/ask" className="ml-auto text-xs text-primary hover:underline">
          + Add more
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {widgets.map((w) => (
          <div key={w.id} className="bg-card rounded-2xl border border-border card-shadow relative group">
            <button
              onClick={() => handleRemove(w.id)}
              className="absolute top-3 right-3 z-10 w-6 h-6 rounded-full bg-muted/80 hover:bg-destructive/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
              title="Remove from dashboard"
            >
              <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
            </button>

            <div className="px-5 pt-4 pb-3 border-b border-border">
              <div className="flex items-start gap-2 pr-7">
                <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <p className="text-xs font-semibold text-foreground line-clamp-2">{w.question}</p>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">{w.summary}</p>
            </div>

            <div className="p-4">
              {w.chartType !== "table" ? (
                <SmartChart
                  rows={w.rows}
                  columns={w.columns}
                  chartType={w.chartType}
                  height={200}
                />
              ) : (
                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card">
                      <tr className="border-b border-border">
                        {w.columns.map((col) => (
                          <th key={col} className="text-left px-2 py-1.5 text-muted-foreground font-semibold uppercase tracking-wider whitespace-nowrap">
                            {col.replace(/_/g, " ")}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {w.rows.slice(0, 20).map((row, i) => (
                        <tr key={i} className="border-b border-border last:border-0">
                          {w.columns.map((col) => (
                            <td key={col} className="px-2 py-1.5 text-foreground whitespace-nowrap">
                              {row[col] != null ? String(row[col]) : "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-5 pb-3">
              <p className="text-[10px] text-muted-foreground/50">
                Saved {new Date(w.savedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

