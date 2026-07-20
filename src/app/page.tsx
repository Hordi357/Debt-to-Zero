"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAppData } from "@/lib/store";
import { simulatePayoff } from "@/lib/payoff";
import { detectSubscriptions } from "@/lib/subscriptions";
import { totalMonthlyIncome, totalMonthlyBills, totalMonthlySubscriptions, totalMonthlySavings } from "@/lib/cashflow";
import { projectGoal } from "@/lib/savings";
import { formatCurrency, formatMonths } from "@/lib/format";

export default function Dashboard() {
  const { data, hydrated } = useAppData();

  const avalanche = useMemo(
    () => simulatePayoff(data.debts, data.extraPayment, "avalanche"),
    [data.debts, data.extraPayment]
  );

  const untrackedCount = useMemo(() => {
    const detected = detectSubscriptions(data.transactions);
    const trackedNames = new Set(data.subscriptions.map((s) => s.name.toLowerCase()));
    return detected.filter((d) => !trackedNames.has(d.name.toLowerCase())).length;
  }, [data.transactions, data.subscriptions]);

  if (!hydrated) return null;

  const totalDebt = data.debts.reduce((s, d) => s + d.balance, 0);
  const hasDebts = data.debts.length > 0;
  const hasIncome = data.income.length > 0;
  const hasBills = data.bills.length > 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          A clear-eyed view of where you stand — and how fast you can be debt-free without giving up your life.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
        <StatCard label="Total debt" value={formatCurrency(totalDebt)} />
        <StatCard label="Monthly income" value={formatCurrency(totalMonthlyIncome(data))} />
        <StatCard label="Monthly bills" value={formatCurrency(totalMonthlyBills(data))} />
        <StatCard label="Subscriptions" value={formatCurrency(totalMonthlySubscriptions(data)) + "/mo"} />
        <StatCard label="Saving for goals" value={formatCurrency(totalMonthlySavings(data)) + "/mo"} />
        <StatCard label="Extra toward debt" value={formatCurrency(data.extraPayment) + "/mo"} />
        <StatCard
          label="Debt-free in"
          value={hasDebts && avalanche.feasible ? formatMonths(avalanche.months) : "—"}
        />
      </div>

      {untrackedCount > 0 && (
        <Link
          href="/subscriptions"
          className="rounded-lg border border-dashed border-black/20 p-4 text-sm underline dark:border-white/20"
        >
          {untrackedCount} potential subscription{untrackedCount === 1 ? "" : "s"} found in your transactions →
        </Link>
      )}

      {(!hasDebts || !hasIncome) && (
        <section className="rounded-lg border border-dashed border-black/20 p-5 dark:border-white/20">
          <h2 className="font-semibold">Get started</h2>
          <ol className="mt-3 flex flex-col gap-2 text-sm">
            <ChecklistItem done={hasDebts} href="/debts" label="Add your debts (balances, APRs, minimum payments)" />
            <ChecklistItem done={hasIncome} href="/income" label="Add your income sources" />
            <ChecklistItem done={hasBills} href="/income" label="Add your recurring bills (rent, utilities, insurance, etc.)" />
            <ChecklistItem done={data.transactions.length > 0} href="/import" label="Import bank statements (optional, sanity-checks your budget)" />
            <ChecklistItem done={data.extraPayment > 0} href="/plan" label="Review your avalanche vs. snowball payoff plan" />
          </ol>
        </section>
      )}

      {hasDebts && (
        <section className="rounded-lg border border-black/10 p-5 dark:border-white/10">
          <h2 className="font-semibold">Your debts</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {data.debts.map((d) => (
              <li key={d.id} className="flex items-center justify-between">
                <span>{d.name}</span>
                <span className="text-black/60 dark:text-white/60">
                  {formatCurrency(d.balance)} @ {d.apr}%
                </span>
              </li>
            ))}
          </ul>
          <Link href="/plan" className="mt-4 inline-block text-sm font-medium underline">
            See your full payoff plan →
          </Link>
        </section>
      )}

      {data.savingsGoals.length > 0 && (
        <section className="rounded-lg border border-black/10 p-5 dark:border-white/10">
          <h2 className="font-semibold">Savings goals</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {data.savingsGoals.map((g) => {
              const { progressPct } = projectGoal(g);
              return (
                <li key={g.id} className="flex items-center justify-between">
                  <span>{g.name}</span>
                  <span className="text-black/60 dark:text-white/60">
                    {formatCurrency(g.currentSaved)} / {formatCurrency(g.targetAmount)} ({Math.round(progressPct)}%)
                  </span>
                </li>
              );
            })}
          </ul>
          <Link href="/savings" className="mt-4 inline-block text-sm font-medium underline">
            Manage savings goals →
          </Link>
        </section>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-black/10 p-4 dark:border-white/10">
      <p className="text-xs text-black/50 dark:text-white/50">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function ChecklistItem({ done, href, label }: { done: boolean; href: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
          done ? "bg-green-600 text-white" : "border border-black/30 dark:border-white/30"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      <Link href={href} className={done ? "text-black/50 line-through dark:text-white/50" : "underline"}>
        {label}
      </Link>
    </li>
  );
}
