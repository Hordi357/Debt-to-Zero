"use client";

import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useAppData } from "@/lib/store";
import { parseBankCsv, CsvParseResult } from "@/lib/csv";
import { categorizeSpending, SpendingCategory } from "@/lib/categorize";
import { formatCurrency } from "@/lib/format";

const CATEGORY_COLORS: Record<SpendingCategory, string> = {
  Groceries: "#16a34a",
  Dining: "#f97316",
  Transport: "#2563eb",
  Utilities: "#eab308",
  Entertainment: "#a855f7",
  Shopping: "#ec4899",
  Health: "#06b6d4",
  Other: "#6b7280",
};

const DISCRETIONARY_CATEGORIES = new Set<SpendingCategory>(["Dining", "Entertainment", "Shopping"]);

export default function ImportPage() {
  const { data, update, hydrated } = useAppData();
  const [preview, setPreview] = useState<CsvParseResult | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string>("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setFileName(file.name);
    try {
      const text = await file.text();
      const result = parseBankCsv(text);
      if (result.transactions.length === 0) {
        setError("Couldn't find recognizable date/amount columns in this file. Supported headers: Date, Description, Amount (or Debit/Credit).");
        setPreview(null);
        return;
      }
      setPreview(result);
    } catch {
      setError("Couldn't read that file. Make sure it's a CSV export from your bank.");
      setPreview(null);
    }
  }

  function confirmImport() {
    if (!preview) return;
    update((prev) => ({ ...prev, transactions: [...prev.transactions, ...preview.transactions] }));
    setPreview(null);
    setFileName("");
  }

  function clearTransactions() {
    update((prev) => ({ ...prev, transactions: [] }));
  }

  const categoryTotals = useMemo(() => categorizeSpending(data.transactions), [data.transactions]);

  if (!hydrated) return null;

  const totalOut = data.transactions.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  const monthsSpanned = new Set(data.transactions.map((t) => t.date.slice(0, 7))).size || 1;
  const avgMonthlySpend = Math.abs(totalOut) / monthsSpanned;

  const suggestedDiscretionary = categoryTotals
    .filter((c) => DISCRETIONARY_CATEGORIES.has(c.category))
    .reduce((s, c) => s + c.avgMonthly, 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Import Statements</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Export a CSV from your bank or credit card&apos;s website and drop it here. Nothing is sent anywhere —
          it&apos;s parsed right in your browser.
        </p>
      </div>

      <div className="rounded-lg border border-dashed border-black/20 p-6 text-center dark:border-white/20">
        <input type="file" accept=".csv" onChange={handleFile} className="text-sm" />
        {fileName && <p className="mt-2 text-xs text-black/50 dark:text-white/50">{fileName}</p>}
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {preview && (
        <div className="flex flex-col gap-3">
          <p className="text-sm">
            Detected {preview.transactions.length} transactions
            {preview.skippedRows > 0 && ` (${preview.skippedRows} rows skipped — couldn't parse date/amount)`}.
          </p>
          <div className="max-h-64 overflow-y-auto rounded-lg border border-black/10 dark:border-white/10">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-black/5 text-left dark:bg-white/5">
                <tr>
                  <th className="px-4 py-2 font-medium">Date</th>
                  <th className="px-4 py-2 font-medium">Description</th>
                  <th className="px-4 py-2 font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {preview.transactions.slice(0, 50).map((t) => (
                  <tr key={t.id} className="border-t border-black/10 dark:border-white/10">
                    <td className="px-4 py-2">{t.date}</td>
                    <td className="px-4 py-2">{t.description}</td>
                    <td className={`px-4 py-2 ${t.amount < 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>
                      {formatCurrency(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={confirmImport} className="w-fit rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
            Add these to my transaction history
          </button>
        </div>
      )}

      {data.transactions.length > 0 && (
        <section className="rounded-lg border border-black/10 bg-black/5 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
              Imported so far
            </h2>
            <button onClick={clearTransactions} className="text-xs text-red-600 hover:underline dark:text-red-400">
              Clear all
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-black/50 dark:text-white/50">Transactions</dt>
              <dd className="text-base font-medium">{data.transactions.length}</dd>
            </div>
            <div>
              <dt className="text-black/50 dark:text-white/50">Total spent</dt>
              <dd className="text-base font-medium">{formatCurrency(Math.abs(totalOut))}</dd>
            </div>
            <div>
              <dt className="text-black/50 dark:text-white/50">Avg. monthly spend</dt>
              <dd className="text-base font-medium">{formatCurrency(avgMonthlySpend)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-black/50 dark:text-white/50">
            Use this average monthly spend as a sanity check against the budget you enter on the Income &amp;
            Budget page.
          </p>
        </section>
      )}

      {categoryTotals.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
            Spending by category
          </h2>
          <p className="-mt-2 text-xs text-black/50 dark:text-white/50">
            Roughly categorized from your imported transactions — a real picture of where money goes, instead of
            a guess.
          </p>
          <div className="h-72 rounded-lg border border-black/10 p-4 dark:border-white/10">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryTotals} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatCurrency(v)} fontSize={12} />
                <YAxis type="category" dataKey="category" width={90} fontSize={12} />
                <Tooltip formatter={(v) => formatCurrency(Number(v))} labelFormatter={(c) => c} />
                <Bar dataKey="avgMonthly" name="Avg. monthly" radius={[0, 4, 4, 0]}>
                  {categoryTotals.map((c) => (
                    <Cell key={c.category} fill={CATEGORY_COLORS[c.category]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="rounded-lg border border-black/10 bg-black/5 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-sm">
              Dining, Entertainment, and Shopping average{" "}
              <span className="font-medium">{formatCurrency(suggestedDiscretionary)}/mo</span> — a real,
              data-backed number for your Discretionary budget instead of a guess.
            </p>
            <button
              onClick={() => update((prev) => ({ ...prev, budget: { ...prev.budget, discretionaryMonthly: suggestedDiscretionary } }))}
              className="mt-3 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background"
            >
              Use {formatCurrency(suggestedDiscretionary)}/mo as my Discretionary budget →
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
