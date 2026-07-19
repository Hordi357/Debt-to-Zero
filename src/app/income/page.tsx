"use client";

import { useState } from "react";
import { useAppData, genId } from "@/lib/store";
import { IncomeSource } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

const inputClass =
  "w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20";

export default function IncomePage() {
  const { data, update, hydrated } = useAppData();
  const [form, setForm] = useState({ name: "", monthlyAmount: "" });

  function addIncome(e: React.FormEvent) {
    e.preventDefault();
    const monthlyAmount = Number(form.monthlyAmount);
    if (!form.name || isNaN(monthlyAmount)) return;
    const source: IncomeSource = { id: genId(), name: form.name, monthlyAmount };
    update((prev) => ({ ...prev, income: [...prev.income, source] }));
    setForm({ name: "", monthlyAmount: "" });
  }

  function removeIncome(id: string) {
    update((prev) => ({ ...prev, income: prev.income.filter((i) => i.id !== id) }));
  }

  if (!hydrated) return null;

  const totalIncome = data.income.reduce((s, i) => s + i.monthlyAmount, 0);
  const totalMinPayments = data.debts.reduce((s, d) => s + d.minPayment, 0);
  const suggestedExtra = Math.max(
    0,
    totalIncome - data.budget.essentialMonthly - data.budget.lifestyleMonthly - totalMinPayments
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Income &amp; Budget</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Set your income and how much your normal lifestyle actually costs. Whatever&apos;s left over is what
          can go toward debt without you feeling it.
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          Monthly income
        </h2>
        <form onSubmit={addIncome} className="grid grid-cols-2 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Source</label>
            <input className={inputClass} placeholder="Paycheck" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Amount / mo ($)</label>
            <input className={inputClass} type="number" step="0.01" placeholder="4500" value={form.monthlyAmount} onChange={(e) => setForm({ ...form, monthlyAmount: e.target.value })} />
          </div>
          <div className="flex items-end">
            <button type="submit" className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
              Add
            </button>
          </div>
        </form>

        {data.income.length > 0 && (
          <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/10">
            {data.income.map((i) => (
              <li key={i.id} className="flex items-center justify-between px-4 py-2 text-sm">
                <span>{i.name}</span>
                <div className="flex items-center gap-3">
                  <span>{formatCurrency(i.monthlyAmount)}</span>
                  <button onClick={() => removeIncome(i.id)} className="text-xs text-red-600 hover:underline dark:text-red-400">
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          Monthly lifestyle budget
        </h2>
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">
              Essential spending ($/mo)
            </label>
            <p className="mb-2 text-xs text-black/50 dark:text-white/50">Rent/mortgage, utilities, groceries, insurance, transportation.</p>
            <input
              className={inputClass}
              type="number"
              step="0.01"
              value={data.budget.essentialMonthly || ""}
              onChange={(e) =>
                update((prev) => ({ ...prev, budget: { ...prev.budget, essentialMonthly: Number(e.target.value) || 0 } }))
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">
              Lifestyle spending ($/mo)
            </label>
            <p className="mb-2 text-xs text-black/50 dark:text-white/50">Dining out, entertainment, subscriptions, hobbies — the stuff you don&apos;t want to give up.</p>
            <input
              className={inputClass}
              type="number"
              step="0.01"
              value={data.budget.lifestyleMonthly || ""}
              onChange={(e) =>
                update((prev) => ({ ...prev, budget: { ...prev.budget, lifestyleMonthly: Number(e.target.value) || 0 } }))
              }
            />
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-black/10 bg-black/5 p-4 dark:border-white/10 dark:bg-white/5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">Summary</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-black/50 dark:text-white/50">Total income</dt>
            <dd className="text-base font-medium">{formatCurrency(totalIncome)}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Lifestyle budget</dt>
            <dd className="text-base font-medium">{formatCurrency(data.budget.essentialMonthly + data.budget.lifestyleMonthly)}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Debt minimums</dt>
            <dd className="text-base font-medium">{formatCurrency(totalMinPayments)}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Available to accelerate payoff</dt>
            <dd className="text-base font-medium">{formatCurrency(suggestedExtra)}</dd>
          </div>
        </dl>
        <button
          onClick={() => update((prev) => ({ ...prev, extraPayment: suggestedExtra }))}
          className="mt-4 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Use {formatCurrency(suggestedExtra)}/mo as my extra debt payment →
        </button>
      </section>
    </div>
  );
}
