"use client";

import { useState } from "react";
import { useAppData, genId } from "@/lib/store";
import { Debt } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

const inputClass =
  "w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20";

const cellInputClass =
  "w-24 rounded-md border border-black/15 bg-transparent px-2 py-1 text-sm outline-none focus:border-foreground dark:border-white/20";

export default function DebtsPage() {
  const { data, update, hydrated } = useAppData();
  const [form, setForm] = useState({ name: "", balance: "", apr: "", minPayment: "" });

  function addDebt(e: React.FormEvent) {
    e.preventDefault();
    const balance = Number(form.balance);
    const apr = Number(form.apr);
    const minPayment = Number(form.minPayment);
    if (!form.name || isNaN(balance) || isNaN(apr) || isNaN(minPayment)) return;

    const debt: Debt = { id: genId(), name: form.name, balance, apr, minPayment };
    update((prev) => ({ ...prev, debts: [...prev.debts, debt] }));
    setForm({ name: "", balance: "", apr: "", minPayment: "" });
  }

  function removeDebt(id: string) {
    update((prev) => ({ ...prev, debts: prev.debts.filter((d) => d.id !== id) }));
  }

  function updateDebt(id: string, patch: Partial<Pick<Debt, "balance" | "apr" | "minPayment">>) {
    update((prev) => ({ ...prev, debts: prev.debts.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
  }

  function logPayment(id: string, amount: number) {
    update((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => (d.id === id ? { ...d, balance: Math.max(0, d.balance - amount) } : d)),
      debtPayments: [...prev.debtPayments, { id: genId(), debtId: id, date: new Date().toISOString().slice(0, 10), amount }],
    }));
  }

  const totalBalance = data.debts.reduce((s, d) => s + d.balance, 0);
  const totalMinPayments = data.debts.reduce((s, d) => s + d.minPayment, 0);

  if (!hydrated) return null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Debts</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Add every debt you owe — credit cards, student loans, auto loans, personal loans. Balance, APR, and
          minimum payment are all editable directly, and logging a payment updates the balance and records it to
          your payoff history.
        </p>
      </div>

      <form onSubmit={addDebt} className="grid grid-cols-2 gap-4 rounded-lg border border-black/10 p-4 dark:border-white/10 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Name</label>
          <input className={inputClass} placeholder="Visa Card" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Balance ($)</label>
          <input className={inputClass} type="number" step="0.01" placeholder="4200" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">APR (%)</label>
          <input className={inputClass} type="number" step="0.01" placeholder="22.99" value={form.apr} onChange={(e) => setForm({ ...form, apr: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-black/60 dark:text-white/60">Min payment ($)</label>
          <input className={inputClass} type="number" step="0.01" placeholder="120" value={form.minPayment} onChange={(e) => setForm({ ...form, minPayment: e.target.value })} />
        </div>
        <div className="col-span-2 flex items-end sm:col-span-4">
          <button type="submit" className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
            Add debt
          </button>
        </div>
      </form>

      {data.debts.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
          <table className="w-full text-sm">
            <thead className="bg-black/5 text-left dark:bg-white/5">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Balance</th>
                <th className="px-4 py-2 font-medium">APR</th>
                <th className="px-4 py-2 font-medium">Min payment</th>
                <th className="px-4 py-2 font-medium">Log payment</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.debts.map((d) => (
                <DebtRow key={d.id} debt={d} onUpdate={updateDebt} onRemove={removeDebt} onLogPayment={logPayment} />
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-black/10 font-medium dark:border-white/10">
                <td className="px-4 py-2">Total</td>
                <td className="px-4 py-2">{formatCurrency(totalBalance)}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2">{formatCurrency(totalMinPayments)}</td>
                <td />
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {data.debts.length === 0 && (
        <p className="text-sm text-black/50 dark:text-white/50">No debts added yet.</p>
      )}
    </div>
  );
}

function DebtRow({
  debt,
  onUpdate,
  onRemove,
  onLogPayment,
}: {
  debt: Debt;
  onUpdate: (id: string, patch: Partial<Pick<Debt, "balance" | "apr" | "minPayment">>) => void;
  onRemove: (id: string) => void;
  onLogPayment: (id: string, amount: number) => void;
}) {
  const [draftBalance, setDraftBalance] = useState(String(debt.balance));
  const [draftApr, setDraftApr] = useState(String(debt.apr));
  const [draftMinPayment, setDraftMinPayment] = useState(String(debt.minPayment));
  const [paymentAmount, setPaymentAmount] = useState("");

  function commit(field: "balance" | "apr" | "minPayment", draft: string, setDraft: (v: string) => void) {
    const parsed = Number(draft);
    if (!isNaN(parsed) && parsed !== debt[field]) {
      onUpdate(debt.id, { [field]: parsed });
    } else {
      setDraft(String(debt[field]));
    }
  }

  function submitPayment() {
    const amount = Number(paymentAmount);
    if (!amount || isNaN(amount) || amount <= 0) return;
    onLogPayment(debt.id, amount);
    setPaymentAmount("");
  }

  return (
    <tr className="border-t border-black/10 dark:border-white/10">
      <td className="px-4 py-2">{debt.name}</td>
      <td className="px-4 py-2">
        <input
          className={cellInputClass}
          type="number"
          step="0.01"
          value={draftBalance}
          onChange={(e) => setDraftBalance(e.target.value)}
          onBlur={() => commit("balance", draftBalance, setDraftBalance)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </td>
      <td className="px-4 py-2">
        <input
          className={cellInputClass}
          type="number"
          step="0.01"
          value={draftApr}
          onChange={(e) => setDraftApr(e.target.value)}
          onBlur={() => commit("apr", draftApr, setDraftApr)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
        %
      </td>
      <td className="px-4 py-2">
        <input
          className={cellInputClass}
          type="number"
          step="0.01"
          value={draftMinPayment}
          onChange={(e) => setDraftMinPayment(e.target.value)}
          onBlur={() => commit("minPayment", draftMinPayment, setDraftMinPayment)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-1">
          <input
            className={cellInputClass + " w-20"}
            type="number"
            step="0.01"
            placeholder="Amount"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
          />
          <button
            onClick={submitPayment}
            className="rounded-md border border-black/15 px-2 py-1 text-xs font-medium hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
          >
            Log
          </button>
        </div>
      </td>
      <td className="px-4 py-2 text-right">
        <button onClick={() => onRemove(debt.id)} className="text-xs text-red-600 hover:underline dark:text-red-400">
          Remove
        </button>
      </td>
    </tr>
  );
}
