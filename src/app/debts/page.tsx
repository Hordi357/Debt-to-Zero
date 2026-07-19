"use client";

import { useState } from "react";
import { useAppData, genId } from "@/lib/store";
import { Debt } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

const inputClass =
  "w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20";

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

  const totalBalance = data.debts.reduce((s, d) => s + d.balance, 0);
  const totalMinPayments = data.debts.reduce((s, d) => s + d.minPayment, 0);

  if (!hydrated) return null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Debts</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Add every debt you owe — credit cards, student loans, auto loans, personal loans.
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
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.debts.map((d) => (
                <tr key={d.id} className="border-t border-black/10 dark:border-white/10">
                  <td className="px-4 py-2">{d.name}</td>
                  <td className="px-4 py-2">{formatCurrency(d.balance)}</td>
                  <td className="px-4 py-2">{d.apr}%</td>
                  <td className="px-4 py-2">{formatCurrency(d.minPayment)}</td>
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => removeDebt(d.id)} className="text-xs text-red-600 hover:underline dark:text-red-400">
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-black/10 font-medium dark:border-white/10">
                <td className="px-4 py-2">Total</td>
                <td className="px-4 py-2">{formatCurrency(totalBalance)}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2">{formatCurrency(totalMinPayments)}</td>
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
