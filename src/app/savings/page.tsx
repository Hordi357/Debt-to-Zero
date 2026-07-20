"use client";

import { useState } from "react";
import { useAppData, genId } from "@/lib/store";
import { SavingsGoal } from "@/lib/types";
import { projectGoal } from "@/lib/savings";
import { totalMonthlySavings } from "@/lib/cashflow";
import { formatCurrency, formatMonths } from "@/lib/format";

const inputClass =
  "w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20";

export default function SavingsPage() {
  const { data, update, hydrated } = useAppData();
  const [form, setForm] = useState({ name: "", targetAmount: "", monthlyContribution: "", targetDate: "" });
  const [depositAmounts, setDepositAmounts] = useState<Record<string, string>>({});

  function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const targetAmount = Number(form.targetAmount);
    const monthlyContribution = Number(form.monthlyContribution);
    if (!form.name || isNaN(targetAmount) || isNaN(monthlyContribution)) return;
    const goal: SavingsGoal = {
      id: genId(),
      name: form.name,
      targetAmount,
      currentSaved: 0,
      monthlyContribution,
      targetDate: form.targetDate || undefined,
    };
    update((prev) => ({ ...prev, savingsGoals: [...prev.savingsGoals, goal] }));
    setForm({ name: "", targetAmount: "", monthlyContribution: "", targetDate: "" });
  }

  function removeGoal(id: string) {
    update((prev) => ({ ...prev, savingsGoals: prev.savingsGoals.filter((g) => g.id !== id) }));
  }

  function logDeposit(id: string) {
    const amount = Number(depositAmounts[id]);
    if (!amount || isNaN(amount)) return;
    update((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.map((g) => (g.id === id ? { ...g, currentSaved: g.currentSaved + amount } : g)),
    }));
    setDepositAmounts((prev) => ({ ...prev, [id]: "" }));
  }

  if (!hydrated) return null;

  const totalMonthly = totalMonthlySavings(data);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Savings Goals</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Trips, big purchases, an emergency fund — set aside money for what matters, and it&apos;s automatically
          factored into your debt payoff plan so you don&apos;t accidentally double-spend it.
        </p>
      </div>

      <form onSubmit={addGoal} className="grid grid-cols-2 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-4">
        <div className="col-span-2">
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Goal</label>
          <input
            className={inputClass}
            placeholder="Italy Trip"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Target amount ($)</label>
          <input
            className={inputClass}
            type="number"
            step="0.01"
            placeholder="3000"
            value={form.targetAmount}
            onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Monthly contribution ($)</label>
          <input
            className={inputClass}
            type="number"
            step="0.01"
            placeholder="200"
            value={form.monthlyContribution}
            onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })}
          />
        </div>
        <div className="col-span-2 sm:col-span-3">
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Target date (optional)</label>
          <input
            className={inputClass}
            type="date"
            value={form.targetDate}
            onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="w-full rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
            Add goal
          </button>
        </div>
      </form>

      {data.savingsGoals.length === 0 ? (
        <p className="text-sm text-black/50 dark:text-white/50">No savings goals yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium">{formatCurrency(totalMonthly)}/mo total across all goals</p>
          {data.savingsGoals.map((g) => {
            const { remaining, progressPct, monthsToGoal, reached } = projectGoal(g);
            return (
              <div key={g.id} className="rounded-lg border border-black/10 p-4 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{g.name}</h3>
                  <button onClick={() => removeGoal(g.id)} className="text-xs text-red-600 hover:underline dark:text-red-400">
                    Remove
                  </button>
                </div>
                <p className="mt-1 text-xs text-black/50 dark:text-white/50">
                  {formatCurrency(g.currentSaved)} of {formatCurrency(g.targetAmount)} saved ·{" "}
                  {formatCurrency(g.monthlyContribution)}/mo
                  {g.targetDate && <> · targeting {g.targetDate}</>}
                </p>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-foreground transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-black/60 dark:text-white/60">
                  {reached
                    ? "Goal reached! 🎉"
                    : monthsToGoal !== null
                      ? `${formatCurrency(remaining)} to go — about ${formatMonths(monthsToGoal)} at this rate`
                      : `${formatCurrency(remaining)} to go — set a monthly contribution to project a timeline`}
                </p>

                {!reached && (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      className={inputClass + " w-32"}
                      type="number"
                      step="0.01"
                      placeholder="Amount saved"
                      value={depositAmounts[g.id] ?? ""}
                      onChange={(e) => setDepositAmounts((prev) => ({ ...prev, [g.id]: e.target.value }))}
                    />
                    <button
                      onClick={() => logDeposit(g.id)}
                      className="rounded-md border border-black/15 px-3 py-2 text-xs font-medium hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
                    >
                      Log deposit
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
