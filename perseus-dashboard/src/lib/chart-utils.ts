export type ChartType = "bar" | "line" | "pie" | "table";

export interface ChartOption {
  type: ChartType;
  label: string;
  icon: string;
  reason: string;
}

type ResultRow = Record<string, string | number | null>;

const DATE_KEYWORDS = ["month", "year", "date", "week", "quarter", "period", "day", "time"];
const CURRENCY_KEYWORDS = ["revenue", "amount", "total", "cost", "price", "value", "sales", "ext", "invoice"];
const COUNT_KEYWORDS = ["count", "cnt", "num", "total", "qty", "quantity", "orders", "invoices"];

function isNumericColumn(rows: ResultRow[], col: string): boolean {
  const nonNulls = rows.filter(r => r[col] !== null && r[col] !== "");
  if (nonNulls.length === 0) return false;
  return nonNulls.every(r => !isNaN(Number(r[col])));
}

function isDateColumn(col: string): boolean {
  return DATE_KEYWORDS.some(k => col.toLowerCase().includes(k));
}

function isLabelColumn(col: string): boolean {
  return !DATE_KEYWORDS.some(k => col.toLowerCase().includes(k));
}

export function detectChartOptions(rows: ResultRow[], columns: string[]): ChartOption[] {
  const options: ChartOption[] = [];

  if (rows.length === 0 || columns.length < 2) {
    return [{ type: "table", label: "Table", icon: "table", reason: "Showing results as a table" }];
  }

  const numericCols = columns.filter(c => isNumericColumn(rows, c));
  const labelCol = columns.find(c => !isNumericColumn(rows, c));
  const dateCol = columns.find(c => isDateColumn(c));
  const hasNumeric = numericCols.length > 0;
  const hasLabel = !!labelCol;
  const rowCount = rows.length;

  // Line chart: time-series data
  if (dateCol && hasNumeric) {
    options.push({
      type: "line",
      label: "Line Chart",
      icon: "trending-up",
      reason: `Trend over ${dateCol}`,
    });
  }

  // Bar chart: categorical comparisons
  if (hasLabel && hasNumeric && rowCount <= 30) {
    options.push({
      type: "bar",
      label: "Bar Chart",
      icon: "bar-chart",
      reason: `Compare ${numericCols[0]} by ${labelCol}`,
    });
  }

  // Pie chart: distributions with few categories
  if (hasLabel && numericCols.length === 1 && rowCount >= 2 && rowCount <= 10) {
    options.push({
      type: "pie",
      label: "Pie Chart",
      icon: "pie-chart",
      reason: `Share of ${numericCols[0]} by ${labelCol}`,
    });
  }

  // Table always available
  options.push({ type: "table", label: "Table", icon: "table", reason: "Full data table" });

  return options;
}

export function detectBestChart(rows: ResultRow[], columns: string[]): ChartType {
  const opts = detectChartOptions(rows, columns);
  return opts[0]?.type ?? "table";
}

export interface ChartConfig {
  labelKey: string;
  valueKeys: string[];
  isDate: boolean;
}

export function getChartConfig(rows: ResultRow[], columns: string[]): ChartConfig {
  const numericCols = columns.filter(c => isNumericColumn(rows, c));
  const nonNumericCols = columns.filter(c => !isNumericColumn(rows, c));
  const labelKey = nonNumericCols[0] ?? columns[0];
  const valueKeys = numericCols.length > 0 ? numericCols : columns.slice(1);
  const isDate = isDateColumn(labelKey);
  return { labelKey, valueKeys, isDate };
}

export interface SavedWidget {
  id: string;
  question: string;
  summary: string;
  rows: ResultRow[];
  columns: string[];
  chartType: ChartType;
  savedAt: string;
}

const STORAGE_KEY = "perseus_saved_widgets";

export function getSavedWidgets(): SavedWidget[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveWidget(widget: Omit<SavedWidget, "id" | "savedAt">): SavedWidget {
  const all = getSavedWidgets();
  const newWidget: SavedWidget = {
    ...widget,
    id: crypto.randomUUID(),
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([newWidget, ...all].slice(0, 8)));
  return newWidget;
}

export function removeWidget(id: string): void {
  const all = getSavedWidgets();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all.filter(w => w.id !== id)));
}
