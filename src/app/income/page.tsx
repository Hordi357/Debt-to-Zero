"use client";

import { useState } from "react";
import { useAppData, genId } from "@/lib/store";
import { Bill, Cadence, IncomeSource } from "@/lib/types";
import {
  totalMonthlyIncome,
  totalMonthlyBills,
  totalMonthlySubscriptions,
  totalMonthlySavings,
  totalMonthlyDebtMinimums,
  availableForDebt,
} from "@/lib/cashflow";
import { monthlyEquivalent } from "@/lib/recurring";
import { formatCurrency } from "@/lib/format";

const inputClass =
  "w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20";

const CADENCES: Cadence[] = ["weekly", "monthly", "quarterly", "annual"];

export default function IncomePage() {
  const { data, update, hydrated } = useAppData();
  const [incomeForm, setIncomeForm] = useState({ name: "", monthlyAmount: "" });
  const [billForm, setBillForm] = useState({ name: "", amount: "", cadence: "monthly" as Cadence });

  function addIncome(e: React.FormEvent) {
    e.preventDefault();
    const monthlyAmount = Number(incomeForm.monthlyAmount);
    if (!incomeForm.name || isNaN(monthlyAmount)) return;
    const source: IncomeSource = { id: genId(), name: incomeForm.name, monthlyAmount };
    update((prev) => ({ ...prev, income: [...prev.income, source] }));
    setIncomeForm({ name: "", monthlyAmount: "" });
  }

  function removeIncome(id: string) {
    update((prev) => ({ ...prev, income: prev.income.filter((i) => i.id !== id) }));
  }

  function addBill(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(billForm.amount);
    if (!billForm.name || isNaN(amount)) return;
    const bill: Bill = { id: genId(), name: billForm.name, amount, cadence: billForm.cadence };
    update((prev) => ({ ...prev, bills: [...prev.bills, bill] }));
    setBillForm({ name: "", amount: "", cadence: "monthly" });
  }

  function removeBill(id: string) {
    update((prev) => ({ ...prev, bills: prev.bills.filter((b) => b.id !== id) }));
  }

  function updateBill(id: string, patch: Partial<Pick<Bill, "amount" | "cadence">>) {
    update((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  }

  if (!hydrated) return null;

  const suggestedExtra = availableForDebt(data);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Income &amp; Budget</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Set your income, your recurring bills, and a small catch-all for everyday spending. Whatever&apos;s left
          over is what can go toward debt without you feeling it.
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          Monthly income
        </h2>
        <form onSubmit={addIncome} className="grid grid-cols-2 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Source</label>
            <input
              className={inputClass}
              placeholder="Paycheck"
              value={incomeForm.name}
              onChange={(e) => setIncomeForm({ ...incomeForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Amount / mo ($)</label>
            <input
              className={inputClass}
              type="number"
              step="0.01"
              placeholder="4500"
              value={incomeForm.monthlyAmount}
              onChange={(e) => setIncomeForm({ ...incomeForm, monthlyAmount: e.target.value })}
            />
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
          Recurring bills
        </h2>
        <p className="-mt-2 text-xs text-black/50 dark:text-white/50">
          Rent/mortgage, utilities, insurance, phone, car payment — anything fixed and recurring that isn&apos;t a
          debt you&apos;re paying down. Amounts that change month to month (like electric or gas) can be edited
          directly whenever a new bill comes in.
        </p>
        <form onSubmit={addBill} className="grid grid-cols-2 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Bill</label>
            <input
              className={inputClass}
              placeholder="Rent"
              value={billForm.name}
              onChange={(e) => setBillForm({ ...billForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Amount ($)</label>
            <input
              className={inputClass}
              type="number"
              step="0.01"
              placeholder="1500"
              value={billForm.amount}
              onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Cadence</label>
            <select
              className={inputClass}
              value={billForm.cadence}
              onChange={(e) => setBillForm({ ...billForm, cadence: e.target.value as Cadence })}
            >
              {CADENCES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 flex items-end sm:col-span-4">
            <button type="submit" className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
              Add bill
            </button>
          </div>
        </form>

        {data.bills.length > 0 && (
          <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/10">
            {data.bills.map((b) => (
              <BillRow key={b.id} bill={b} onUpdate={updateBill} onRemove={removeBill} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
          Everyday spending
        </h2>
        <div className="rounded-lg border border-black/10 p-4 dark:border-white/10">
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">
            Discretionary / misc ($/mo)
          </label>
          <p className="mb-2 text-xs text-black/50 dark:text-white/50">
            Dining out, groceries, random purchases — a catch-all for day-to-day spending you don&apos;t want to
            itemize. (Subscriptions and savings goals are tracked separately and already counted below.)
          </p>
          <input
            className={inputClass}
            type="number"
            step="0.01"
            value={data.budget.discretionaryMonthly || ""}
            onChange={(e) =>
              update((prev) => ({ ...prev, budget: { ...prev.budget, discretionaryMonthly: Number(e.target.value) || 0 } }))
            }
          />
        </div>
      </section>

      <section className="rounded-lg border border-black/10 bg-black/5 p-4 dark:border-white/10 dark:bg-white/5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">Cashflow summary</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-black/50 dark:text-white/50">Total income</dt>
            <dd className="text-base font-medium">{formatCurrency(totalMonthlyIncome(data))}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Bills</dt>
            <dd className="text-base font-medium">{formatCurrency(totalMonthlyBills(data))}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Subscriptions</dt>
            <dd className="text-base font-medium">{formatCurrency(totalMonthlySubscriptions(data))}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Discretionary</dt>
            <dd className="text-base font-medium">{formatCurrency(data.budget.discretionaryMonthly)}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Savings goals</dt>
            <dd className="text-base font-medium">{formatCurrency(totalMonthlySavings(data))}</dd>
          </div>
          <div>
            <dt className="text-black/50 dark:text-white/50">Debt minimums</dt>
            <dd className="text-base font-medium">{formatCurrency(totalMonthlyDebtMinimums(data))}</dd>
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

function BillRow({
  bill,
  onUpdate,
  onRemove,
}: {
  bill: Bill;
  onUpdate: (id: string, patch: Partial<Pick<Bill, "amount" | "cadence">>) => void;
  onRemove: (id: string) => void;
}) {
  const [draftAmount, setDraftAmount] = useState(String(bill.amount));

  function commitAmount() {
    const parsed = Number(draftAmount);
    if (!isNaN(parsed) && parsed !== bill.amount) {
      onUpdate(bill.id, { amount: parsed });
    } else {
      setDraftAmount(String(bill.amount));
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
      <span>{bill.name}</span>
      <div className="flex items-center gap-2">
        <span className="text-black/50 dark:text-white/50">$</span>
        <input
          className="w-24 rounded-md border border-black/15 bg-transparent px-2 py-1 text-sm outline-none focus:border-foreground dark:border-white/20"
          type="number"
          step="0.01"
          value={draftAmount}
          onChange={(e) => setDraftAmount(e.target.value)}
          onBlur={commitAmount}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
        <select
          className="rounded-md border border-black/15 bg-transparent px-2 py-1 text-sm outline-none focus:border-foreground dark:border-white/20"
          value={bill.cadence}
          onChange={(e) => onUpdate(bill.id, { cadence: e.target.value as Cadence })}
        >
          {CADENCES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <span className="text-black/50 dark:text-white/50">
          ({formatCurrency(monthlyEquivalent(bill.amount, bill.cadence))}/mo)
        </span>
        <button onClick={() => onRemove(bill.id)} className="text-xs text-red-600 hover:underline dark:text-red-400">
          Remove
        </button>
      </div>
    </li>
  );
}
