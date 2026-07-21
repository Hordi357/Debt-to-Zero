"use client";

import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useAppData, genId } from "@/lib/store";
import { compareStrategies } from "@/lib/payoff";
import { computeActualPace } from "@/lib/progress";
import { LumpSum } from "@/lib/types";
import { formatCurrency, formatMonths } from "@/lib/format";

const inputClass =
  "w-40 rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20";

export default function PlanPage() {
  const { data, update, hydrated } = useAppData();
  const [lumpForm, setLumpForm] = useState({ name: "", amount: "", date: "" });

  const results = useMemo(
    () => compareStrategies(data.debts, data.extraPayment, data.lumpSums),
    [data.debts, data.extraPayment, data.lumpSums]
  );

  const chartData = useMemo(() => {
    const maxMonths = Math.max(results.avalanche.schedule.length, results.snowball.schedule.length);
    const rows = [];
    for (let m = 0; m < maxMonths; m++) {
      rows.push({
        month: m + 1,
        avalanche: results.avalanche.schedule[m]?.totalBalance ?? 0,
        snowball: results.snowball.schedule[m]?.totalBalance ?? 0,
      });
    }
    return rows;
  }, [results]);

  const pace = useMemo(() => computeActualPace(data.balanceSnapshots), [data.balanceSnapshots]);

  const progressChartData = useMemo(
    () =>
      [...data.balanceSnapshots]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((s) => ({ date: s.date, balance: s.totalBalance })),
    [data.balanceSnapshots]
  );

  function addLumpSum(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(lumpForm.amount);
    if (!lumpForm.name || !lumpForm.date || isNaN(amount)) return;
    const lump: LumpSum = { id: genId(), name: lumpForm.name, amount, date: lumpForm.date };
    update((prev) => ({ ...prev, lumpSums: [...prev.lumpSums, lump] }));
    setLumpForm({ name: "", amount: "", date: "" });
  }

  function removeLumpSum(id: string) {
    update((prev) => ({ ...prev, lumpSums: prev.lumpSums.filter((l) => l.id !== id) }));
  }

  if (!hydrated) return null;

  if (data.debts.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Payoff Plan</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Add at least one debt on the Debts page to see a payoff plan.
        </p>
      </div>
    );
  }

  const totalMinPayments = data.debts.reduce((s, d) => s + d.minPayment, 0);
  const faster = results.avalanche.months <= results.snowball.months ? "avalanche" : "snowball";

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Payoff Plan</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Comparing the two most common debt-elimination strategies against your current numbers.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10">
        <div>
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">
            Extra payment beyond minimums ($/mo)
          </label>
          <input
            className={inputClass}
            type="number"
            step="0.01"
            value={data.extraPayment || ""}
            onChange={(e) => update((prev) => ({ ...prev, extraPayment: Number(e.target.value) || 0 }))}
          />
        </div>
        <p className="text-xs text-black/50 dark:text-white/50">
          Set this on the Income &amp; Budget page based on what&apos;s actually left over, or adjust it here to
          test scenarios. Total minimum payments across all debts: {formatCurrency(totalMinPayments)}/mo.
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          One-time lump sums
        </h2>
        <p className="-mt-2 text-xs text-black/50 dark:text-white/50">
          Tax refund, work bonus, side income — a one-time payment applied in full toward debt the month it lands.
        </p>
        <form onSubmit={addLumpSum} className="grid grid-cols-2 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-4">
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Source</label>
            <input
              className={inputClass}
              placeholder="Tax refund"
              value={lumpForm.name}
              onChange={(e) => setLumpForm({ ...lumpForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Amount ($)</label>
            <input
              className={inputClass}
              type="number"
              step="0.01"
              placeholder="2000"
              value={lumpForm.amount}
              onChange={(e) => setLumpForm({ ...lumpForm, amount: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Date</label>
            <input
              className={inputClass}
              type="date"
              value={lumpForm.date}
              onChange={(e) => setLumpForm({ ...lumpForm, date: e.target.value })}
            />
          </div>
          <div className="col-span-2 flex items-end sm:col-span-4">
            <button type="submit" className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
              Add lump sum
            </button>
          </div>
        </form>

        {data.lumpSums.length > 0 && (
          <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/10">
            {data.lumpSums.map((l) => (
              <li key={l.id} className="flex items-center justify-between px-4 py-2 text-sm">
                <span>
                  {l.name} — {l.date}
                </span>
                <div className="flex items-center gap-3">
                  <span>{formatCurrency(l.amount)}</span>
                  <button onClick={() => removeLumpSum(l.id)} className="text-xs text-red-600 hover:underline dark:text-red-400">
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StrategyCard
          title="Avalanche"
          subtitle="Highest interest rate first — saves the most money"
          highlighted={faster === "avalanche"}
          months={results.avalanche.months}
          interest={results.avalanche.totalInterestPaid}
          order={results.avalanche.payoffOrder}
          feasible={results.avalanche.feasible}
        />
        <StrategyCard
          title="Snowball"
          subtitle="Smallest balance first — quick wins for motivation"
          highlighted={faster === "snowball"}
          months={results.snowball.months}
          interest={results.snowball.totalInterestPaid}
          order={results.snowball.payoffOrder}
          feasible={results.snowball.feasible}
        />
      </div>

      <div className="h-80 rounded-lg border border-black/10 p-4 dark:border-white/10">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          Total balance over time
        </h2>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="month" label={{ value: "Month", position: "insideBottom", offset: -5 }} fontSize={12} />
            <YAxis tickFormatter={(v) => formatCurrency(v)} fontSize={12} width={90} />
            <Tooltip formatter={(v) => formatCurrency(Number(v))} labelFormatter={(m) => `Month ${m}`} />
            <Legend />
            <Line type="monotone" dataKey="avalanche" stroke="#2563eb" dot={false} strokeWidth={2} name="Avalanche" />
            <Line type="monotone" dataKey="snowball" stroke="#f97316" dot={false} strokeWidth={2} name="Snowball" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          Actual vs. plan
        </h2>
        {!pace.hasEnoughHistory ? (
          <p className="text-sm text-black/50 dark:text-white/50">
            Balance history is recorded automatically whenever you edit a debt or log a payment. Check back after
            a few updates to see how your actual pace compares to the plan above.
          </p>
        ) : (
          <>
            <p className="text-sm">
              Actual pace: paying down about{" "}
              <span className="font-medium">{formatCurrency(pace.actualMonthlyPace ?? 0)}/mo</span>.{" "}
              {pace.projectedMonthsAtActualPace !== null ? (
                <>
                  At that rate, you&apos;d be debt-free in{" "}
                  <span className="font-medium">{formatMonths(pace.projectedMonthsAtActualPace)}</span> — the plan
                  above projects {formatMonths(results.avalanche.months)} with avalanche.
                </>
              ) : (
                "Balance hasn't trended down yet, so a payoff date can't be projected from actual pace."
              )}
            </p>
            <div className="h-64 rounded-lg border border-black/10 p-4 dark:border-white/10">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressChartData} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis tickFormatter={(v) => formatCurrency(v)} fontSize={12} width={90} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                  <Line type="monotone" dataKey="balance" stroke="#16a34a" dot strokeWidth={2} name="Actual balance" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function StrategyCard({
  title,
  subtitle,
  highlighted,
  months,
  interest,
  order,
  feasible,
}: {
  title: string;
  subtitle: string;
  highlighted: boolean;
  months: number;
  interest: number;
  order: string[];
  feasible: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-lg border p-4 ${
        highlighted ? "border-foreground" : "border-black/10 dark:border-white/10"
      }`}
    >
      <div>
        <h3 className="font-semibold">
          {title} {highlighted && <span className="ml-1 text-xs font-normal text-green-600 dark:text-green-400">(faster)</span>}
        </h3>
        <p className="text-xs text-black/50 dark:text-white/50">{subtitle}</p>
      </div>
      {!feasible ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          At this payment level, this debt won&apos;t be paid off within 50 years. Increase your extra payment.
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-black/50 dark:text-white/50">Debt-free in</dt>
              <dd className="text-base font-medium">{formatMonths(months)}</dd>
            </div>
            <div>
              <dt className="text-black/50 dark:text-white/50">Total interest paid</dt>
              <dd className="text-base font-medium">{formatCurrency(interest)}</dd>
            </div>
          </dl>
          <div>
            <dt className="mb-1 text-xs text-black/50 dark:text-white/50">Payoff order</dt>
            <ol className="list-inside list-decimal text-sm">
              {order.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ol>
          </div>
        </>
      )}
    </div>
  );
}
