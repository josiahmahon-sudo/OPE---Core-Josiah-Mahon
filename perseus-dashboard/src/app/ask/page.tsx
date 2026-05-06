"use client";

import { useState, useEffect, useRef } from "react";
import {
  Send, Loader2, Sparkles, BarChart2, LineChart, PieChart,
  Table2, LayoutDashboard, Check, ArrowRight, X,
  CreditCard, Lock, Zap, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartChart, type DrillItem } from "@/components/smart-chart";
import {
  detectChartOptions, detectBestChart, saveWidget,
  type ChartType, type ChartOption,
} from "@/lib/chart-utils";
import { cn } from "@/lib/utils";

const FREE_TIER_LIMIT = 2; // questions before paywall
const USAGE_KEY = "perseus_ai_usage";
const PREMIUM_KEY = "perseus_ai_premium";

function getUsage(): number {
  if (typeof window === "undefined") return 0;
  return Number(localStorage.getItem(USAGE_KEY) ?? 0);
}
function incrementUsage() {
  localStorage.setItem(USAGE_KEY, String(getUsage() + 1));
}
function isPremium(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(PREMIUM_KEY) === "true";
}
function setPremium() {
  localStorage.setItem(PREMIUM_KEY, "true");
}

// ─── Paywall Modal ────────────────────────────────────────────────────────────

type PayState = "idle" | "processing" | "success";

function PaywallModal({ onUnlock }: { onUnlock: () => void }) {
  const [payState, setPayState] = useState<PayState>("idle");

  async function handlePay() {
    setPayState("processing");
    await new Promise((r) => setTimeout(r, 2200));
    setPayState("success");
    setPremium();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Card */}
      <div className="relative bg-card border border-border rounded-3xl shadow-2xl w-full max-w-md p-8 animate-in zoom-in-95 duration-200">
        {payState === "success" ? (
          /* Success state */
          <div className="text-center py-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-1">Payment successful!</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Welcome to Perseus Analytics Pro. Unlimited AI queries unlocked.
            </p>
            <button
              onClick={onUnlock}
              className="px-6 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">You&apos;ve reached your free limit</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Perseus Analytics free tier includes {FREE_TIER_LIMIT} AI queries per session.
                </p>
              </div>
            </div>

            {/* Plan comparison */}
            <div className="bg-muted/40 rounded-2xl p-4 mb-6 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Free tier</span>
                <span className="font-semibold line-through text-muted-foreground/60">{FREE_TIER_LIMIT} queries</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">Perseus Pro</span>
                  <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-bold">RECOMMENDED</span>
                </div>
                <span className="font-bold text-foreground">$9.99<span className="text-xs font-normal text-muted-foreground">/mo</span></span>
              </div>
              {[
                "Unlimited AI queries",
                "Advanced drill-down analytics",
                "Priority support",
                "Export to PDF & Excel",
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  {feat}
                </div>
              ))}
            </div>

            {/* Payment button */}
            <button
              onClick={handlePay}
              disabled={payState === "processing"}
              className="w-full flex items-center justify-center gap-3 bg-primary text-primary-foreground rounded-2xl px-5 py-4 font-semibold text-sm transition-all hover:opacity-90 disabled:opacity-70"
            >
              {payState === "processing" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing payment…
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  Use Credit Card ending in 1234
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 mt-3 text-xs text-muted-foreground/60">
              <Lock className="w-3 h-3" />
              Secured by Perseus Pay · Cancel anytime
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Follow-up generation ─────────────────────────────────────────────────────

function getFollowUps(item: DrillItem): string[] {
  const label = item.label;
  const key = item.labelKey.toLowerCase();
  const val = item.valueKey.toLowerCase();

  if (key.includes("month") || key.includes("date") || key.includes("period") || key.includes("year")) {
    return [
      `Show all invoices in ${label}`,
      `Break down ${label} revenue by invoice type`,
      `Which customers had the most orders in ${label}?`,
    ];
  }
  if (key.includes("sales") || key.includes("rep") || key.includes("employee") || key.includes("person")) {
    return [
      `Show all invoices closed by ${label}`,
      `What products does ${label} sell most?`,
      `Show ${label}'s month-by-month revenue trend`,
    ];
  }
  if (key.includes("customer") || key.includes("company") || key.includes("client") || key.includes("name")) {
    return [
      `Show all invoices for ${label}`,
      `What parts does ${label} order most?`,
      `Show ${label}'s order history by month`,
    ];
  }
  if (key.includes("part") || key.includes("product") || key.includes("item") || key.includes("description")) {
    return [
      `Which customers buy ${label} the most?`,
      `Show ${label} sales over the last 12 months`,
      `Which salesperson sells ${label} the most?`,
    ];
  }
  if (key.includes("category") || key.includes("type") || key.includes("class")) {
    return [
      `Show all invoices in the ${label} category`,
      `Top 10 items in ${label} by revenue`,
      `Which customers buy the most ${label}?`,
    ];
  }
  if (val.includes("revenue") || val.includes("amount") || val.includes("total")) {
    return [
      `Give me more details about ${label}`,
      `Show a monthly trend for ${label}`,
      `Compare ${label} to other entries`,
    ];
  }
  return [
    `Give me more details about ${label}`,
    `Show the full breakdown for ${label}`,
    `What changed for ${label} over the last 6 months?`,
  ];
}

// ─── EXAMPLE_QUESTIONS ────────────────────────────────────────────────────────

const EXAMPLE_QUESTIONS = [
  "Which customers haven't ordered in the last 6 months?",
  "What are the top 10 parts by revenue this year?",
  "How many work orders are open right now?",
  "Which salesperson has the highest revenue this year?",
  "Show revenue by month for the last 12 months",
  "Which equipment categories have the most in-stock units?",
];

type ResultRow = Record<string, string | number | null>;

interface AskResult {
  rows: ResultRow[];
  summary: string;
  modelLabel?: string;
  error?: string;
}

const CHART_ICONS: Record<ChartType, React.ElementType> = {
  bar: BarChart2,
  line: LineChart,
  pie: PieChart,
  table: Table2,
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AskPage() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [chartOptions, setChartOptions] = useState<ChartOption[]>([]);
  const [activeChart, setActiveChart] = useState<ChartType>("table");
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<Array<{ question: string; result: AskResult }>>([]);
  const [drillItem, setDrillItem] = useState<DrillItem | null>(null);

  const [showPaywall, setShowPaywall] = useState(false);
  const pendingQuestion = useRef<string>("");

  // usage tracking — loaded on mount (client-only)
  const [usageCount, setUsageCount] = useState(0);
  const [premium, setPremiumState] = useState(false);
  useEffect(() => {
    setUsageCount(getUsage());
    setPremiumState(isPremium());
  }, []);

  async function ask(q: string) {
    if (!q.trim()) return;

    // Paywall check: block on the (FREE_TIER_LIMIT + 1)th request
    if (!premium && usageCount >= FREE_TIER_LIMIT) {
      pendingQuestion.current = q;
      setShowPaywall(true);
      return;
    }

    setLoading(true);
    setResult(null);
    setSaved(false);
    setDrillItem(null);

    // Increment usage counter
    incrementUsage();
    setUsageCount((c) => c + 1);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data: AskResult = await res.json();
      setResult(data);

      if (!data.error && data.rows?.length > 0) {
        const cols = Object.keys(data.rows[0]);
        const opts = detectChartOptions(data.rows, cols);
        setChartOptions(opts);
        setActiveChart(detectBestChart(data.rows, cols));
        setHistory((prev) => [{ question: q, result: data }, ...prev.slice(0, 4)]);
      }
    } catch {
      setResult({ rows: [], summary: "", error: "Failed to connect. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  function handleUnlock() {
    setShowPaywall(false);
    setPremiumState(true);
    // Submit the question they were trying to ask
    if (pendingQuestion.current) {
      ask(pendingQuestion.current);
      pendingQuestion.current = "";
    }
  }

  function handleSave() {
    if (!result?.rows?.length || !question) return;
    const columns = Object.keys(result.rows[0]);
    saveWidget({ question, summary: result.summary, rows: result.rows.slice(0, 100), columns, chartType: activeChart });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  function handleDrill(item: DrillItem) {
    setDrillItem(item);
  }

  function handleFollowUp(q: string) {
    setDrillItem(null);
    setQuestion(q);
    ask(q);
  }

  const columns = result?.rows?.[0] ? Object.keys(result.rows[0]) : [];
  const queriesLeft = Math.max(0, FREE_TIER_LIMIT - usageCount);

  return (
    <>
      {showPaywall && <PaywallModal onUnlock={handleUnlock} />}

      <div className="p-8 max-w-4xl">
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            Ask AI
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Ask any question about Perseus Equipment&apos;s business in plain English.
          </p>
        </div>

        {/* Input */}
        <div className="bg-card rounded-2xl border border-border p-6 card-shadow mb-5">
          <div className="flex items-center justify-between mb-2.5">
            <label className="block text-sm font-semibold text-foreground">Your question</label>
            {!premium && (
              <span className={cn(
                "text-xs font-medium px-2.5 py-1 rounded-full",
                queriesLeft > 0
                  ? "bg-muted text-muted-foreground"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
              )}>
                {queriesLeft > 0
                  ? `${queriesLeft} free ${queriesLeft === 1 ? "query" : "queries"} remaining`
                  : "Free tier limit reached"}
              </span>
            )}
            {premium && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary flex items-center gap-1">
                <Zap className="w-3 h-3" /> Pro · Unlimited
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(question);
                }
              }}
              placeholder="e.g. Which customers had the most invoices last year?"
              rows={2}
              className="flex-1 px-4 py-3 rounded-xl border border-input bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
            />
            <Button
              onClick={() => ask(question)}
              disabled={loading || !question.trim()}
              className="self-end rounded-xl px-5"
              size="lg"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Try an example:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => { setQuestion(q); ask(q); }}
                  className="text-xs px-3 py-1.5 rounded-full bg-muted hover:bg-accent border border-border text-muted-foreground hover:text-foreground transition-all"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-card rounded-2xl border border-border p-10 text-center card-shadow">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">Analyzing your question…</p>
            <p className="text-xs text-muted-foreground mt-1">Querying the database and generating a summary</p>
          </div>
        )}

        {/* Error */}
        {result?.error && !loading && (
          <div className="bg-destructive/8 border border-destructive/20 rounded-2xl p-5">
            <p className="text-sm font-semibold text-destructive mb-1">Something went wrong</p>
            <p className="text-sm text-destructive/80">{result.error}</p>
            {(result.error.toLowerCase().includes("fetch") || result.error.toLowerCase().includes("connect")) && (
              <div className="mt-3 p-3 bg-card border border-border rounded-xl text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground">To use local AI instead:</p>
                <p>1. Install Ollama from <span className="font-mono text-primary">ollama.com</span></p>
                <p>2. Run: <span className="font-mono bg-muted px-1.5 py-0.5 rounded">ollama pull llama3.1</span></p>
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {result && !result.error && !loading && (
          <div className="space-y-4">
            <div className="bg-card rounded-2xl border border-border p-5 card-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center mt-0.5 shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{result.summary}</p>
                </div>
                {result.modelLabel && (
                  <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap">
                    {result.modelLabel}
                  </span>
                )}
              </div>
            </div>

            {result.rows.length > 0 && (
              <div className="bg-card rounded-2xl border border-border card-shadow overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-muted-foreground mr-2">View as:</span>
                    {chartOptions.map((opt) => {
                      const Icon = CHART_ICONS[opt.type];
                      return (
                        <button
                          key={opt.type}
                          onClick={() => { setActiveChart(opt.type); setDrillItem(null); }}
                          title={opt.reason}
                          className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                            activeChart === opt.type
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground border border-border"
                          )}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground">
                      {result.rows.length} row{result.rows.length !== 1 ? "s" : ""}
                    </span>
                    <button
                      onClick={handleSave}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
                        saved
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                          : "bg-primary/10 text-primary hover:bg-primary/20"
                      )}
                    >
                      {saved
                        ? <><Check className="w-3.5 h-3.5" /> Saved to Dashboard</>
                        : <><LayoutDashboard className="w-3.5 h-3.5" /> Save to Dashboard</>
                      }
                    </button>
                  </div>
                </div>

                {activeChart !== "table" ? (
                  <div className="p-5">
                    <SmartChart
                      rows={result.rows}
                      columns={columns}
                      chartType={activeChart}
                      height={300}
                      onDrill={handleDrill}
                    />
                    {!drillItem && (
                      <p className="text-center text-xs text-muted-foreground mt-3 opacity-60">
                        Click any element to drill in
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/30 border-b border-border">
                          {columns.map((col) => (
                            <th key={col} className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                              {col.replace(/_/g, " ")}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.rows.slice(0, 100).map((row, i) => (
                          <tr key={i} className="border-b border-border last:border-0 hover:bg-accent/40 transition-all duration-150 cursor-default group">
                            {columns.map((col) => (
                              <td key={col} className="px-4 py-2.5 text-foreground whitespace-nowrap">
                                {row[col] != null ? String(row[col]) : "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {result.rows.length > 100 && (
                      <p className="px-5 py-3 text-xs text-muted-foreground border-t border-border">
                        Showing first 100 of {result.rows.length} rows
                      </p>
                    )}
                  </div>
                )}

                {drillItem && (
                  <div className="border-t border-border bg-primary/5 px-5 py-4 animate-in slide-in-from-bottom-2 duration-200">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="w-6 h-6 rounded-md bg-primary/15 flex items-center justify-center">
                          <Sparkles className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <span className="text-xs font-semibold text-foreground">
                          Dig deeper into <span className="text-primary">{drillItem.label}</span>
                        </span>
                      </div>
                      <button
                        onClick={() => setDrillItem(null)}
                        className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {getFollowUps(drillItem).map((q) => (
                        <button
                          key={q}
                          onClick={() => handleFollowUp(q)}
                          className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl bg-card border border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground font-medium transition-all duration-150 shadow-sm hover:shadow-md group"
                        >
                          {q}
                          <ArrowRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {result.rows.length === 0 && (
              <div className="bg-card rounded-2xl border border-border p-10 text-center">
                <p className="text-sm text-muted-foreground">No results found for this query.</p>
              </div>
            )}
          </div>
        )}

        {/* Recent questions */}
        {history.length > 1 && (
          <div className="mt-8">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Recent questions</h3>
            <div className="space-y-2">
              {history.slice(1).map((h, i) => (
                <button
                  key={i}
                  onClick={() => { setQuestion(h.question); setResult(h.result); setDrillItem(null); }}
                  className="w-full text-left px-4 py-3 bg-card rounded-xl border border-border hover:border-primary/40 text-sm transition-all card-hover"
                >
                  {h.question}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
