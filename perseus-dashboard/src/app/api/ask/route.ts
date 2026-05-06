import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, type LanguageModel } from "ai";

const DB_SCHEMA = `
You are a helpful data analyst for Perseus Equipment, a regional equipment dealership.
You have read-only access to a SQLite database. Translate the user's plain-English question into a single SQL SELECT query.

Key rules:
- Always use LIMIT (max 500 rows)
- Revenue analytics: use Status IN ('finalized','archived') for InvoiceHeader
- Dates are stored as TEXT like '2025-01-15 00:00:00'. Use strftime() for date functions.
- StockStatus in UnitBase has trailing spaces — use TRIM(StockStatus)
- Use COALESCE to handle NULLs in sums/counts
- Never use DROP, DELETE, UPDATE, INSERT, CREATE, ALTER
- Return ONLY the SQL query, nothing else — no markdown, no explanation

Important tables:
- InvoiceHeader (InvoiceDocId, InvoiceNo, Status, InvoiceType, ActivityDate, CustomerId, CustomerName, CustomerNo, SalesPersonName, TotalInvoice, WOStatusId, WOTechId, WOEstimate, WOUnitDescription)
- InvoiceDetail (ItemId, InvoiceDocId, ItemType, LineNo, DisplayText, Description, Qty, Price, NetExt)
- Customer (CustomerId, CustomerNo, CustomerName, IsActive, CredLimit, CreditHoldFlag)
- Contact (ContactId, CustomerId, FirstName, LastName)
- CustomerEmail (EmailId, ContactId, Addr)
- CustomerPhone (PhoneId, ContactId, Phone)
- SalePart (PartsDetailId, PartId, ItemId, PartNo, Description, Qty, NetExt, AvgCost, MfgCode)
- PartMaster (PartId, MfgId, PartNo, Description, PartStatus)
- PartManufacturer (MfgId, MfgCode, DisplayText)
- UnitBase (UnitId, StockNo, Make, Model, Year, StockStatus, BaseRetail, BaseCost, DateReceived, UnitCategoryId, UnitConditionId)
- UnitCategory (UnitCategoryId, DisplayText)
- UnitCondition (UnitConditionId, DisplayText)
- AppUser (AppUserId, FirstName, LastName, IsServiceTech, IsSales)
- InvoiceSegment (SegmentId, InvDocId, Status, ActualHrs, LaborRate)
- WorkInProgress (WIPId, SegmentId, TechId, ElapsedHours)
- SettingsWorkOrderStatus (WorkOrderStatusId, DisplayText)
- Payment (PaymentId, InvoiceDocId, Amount, Method, EntDate)
- PaymentMethod (PaymentMethodId, DisplayText)
`;

const SUMMARY_PROMPT = `You are a helpful analyst for a dealership manager (non-technical).
Given a SQL query, the question asked, and the result rows, write a 1-3 sentence plain-English summary of the findings.
Be specific and mention key numbers. Do not mention SQL or technical terms.
Keep it conversational and actionable.`;

export async function POST(req: NextRequest) {
  const { question } = await req.json() as { question: string };

  if (!question?.trim()) {
    return NextResponse.json({ error: "Please provide a question." }, { status: 400 });
  }

  // Model priority: OpenAI key → Anthropic key → local Ollama (free, no key needed)
  let model: LanguageModel;
  let modelLabel: string;

  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (openaiKey) {
    model = createOpenAI({ apiKey: openaiKey })("gpt-4o-mini");
    modelLabel = "GPT-4o mini";
  } else if (anthropicKey) {
    model = createAnthropic({ apiKey: anthropicKey })("claude-sonnet-4-5");
    modelLabel = "Claude Sonnet";
  } else {
    const ollamaBaseURL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1";
    const ollamaModel = process.env.OLLAMA_MODEL ?? "llama3.1";
    const ollama = createOpenAI({ baseURL: ollamaBaseURL, apiKey: "ollama" });
    model = ollama(ollamaModel);
    modelLabel = `Ollama (${ollamaModel})`;
  }

  const db = getDb();

  try {
    // Step 1: Generate SQL
    const { text: sqlRaw } = await generateText({
      model,
      system: DB_SCHEMA,
      prompt: question,
    });

    // Strip markdown if model wraps it
    const sql = sqlRaw
      .replace(/```sql\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    // Safety check — only allow SELECT
    const normalized = sql.trim().toUpperCase();
    if (!normalized.startsWith("SELECT") && !normalized.startsWith("WITH")) {
      return NextResponse.json({
        sql,
        rows: [],
        summary: "",
        error: "The AI generated a non-SELECT query, which is not allowed for safety reasons. Please rephrase your question.",
      });
    }

    // Step 2: Run query
    let rows: Record<string, unknown>[] = [];
    try {
      rows = db.prepare(sql).all() as Record<string, unknown>[];
    } catch (dbErr: unknown) {
      return NextResponse.json({
        sql,
        rows: [],
        summary: "",
        error: `Database query failed: ${dbErr instanceof Error ? dbErr.message : String(dbErr)}`,
      });
    }

    // Step 3: Generate plain-English summary
    const preview = JSON.stringify(rows.slice(0, 10));
    const { text: summary } = await generateText({
      model,
      system: SUMMARY_PROMPT,
      prompt: `Question: ${question}\n\nSQL: ${sql}\n\nResult (first 10 rows): ${preview}\nTotal rows: ${rows.length}`,
    });

    return NextResponse.json({ sql, rows, summary, modelLabel });
  } catch (err: unknown) {
    return NextResponse.json({
      sql: "",
      rows: [],
      summary: "",
      error: `AI error: ${err instanceof Error ? err.message : "Unknown error"}`,
    });
  }
}
