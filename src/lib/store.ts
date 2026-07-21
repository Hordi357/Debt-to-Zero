"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth-context";
import {
  AppData,
  emptyAppData,
  BalanceSnapshot,
  Bill,
  Cadence,
  Debt,
  DebtPayment,
  IncomeSource,
  LumpSum,
  SavingsGoal,
  Subscription,
  Transaction,
} from "./types";

export function genId() {
  return Math.random().toString(36).slice(2, 10);
}

// Small pub-sub so any component can surface the last sync error without prop-drilling.
let lastSyncError: string | null = null;
const errorListeners = new Set<() => void>();
function setSyncError(msg: string | null) {
  lastSyncError = msg;
  errorListeners.forEach((l) => l());
}
export function useSyncError() {
  return useSyncExternalStore(
    (listener) => {
      errorListeners.add(listener);
      return () => errorListeners.delete(listener);
    },
    () => lastSyncError,
    () => null
  );
}

type DebtRow = { id: string; name: string; balance: number; apr: number; min_payment: number };
type IncomeRow = { id: string; name: string; monthly_amount: number };
type BillRow = { id: string; name: string; amount: number; cadence: string };
type TransactionRow = { id: string; date: string; description: string; amount: number };
type SettingsRow = { discretionary_monthly: number; extra_payment: number };
type SubscriptionRow = { id: string; name: string; amount: number; cadence: string; last_charge_date: string };
type SavingsGoalRow = {
  id: string;
  name: string;
  target_amount: number;
  current_saved: number;
  monthly_contribution: number;
  target_date: string | null;
};
type DebtPaymentRow = { id: string; debt_id: string; date: string; amount: number };
type BalanceSnapshotRow = { id: string; date: string; total_balance: number };
type LumpSumRow = { id: string; name: string; amount: number; date: string };

const mapDebt = (r: DebtRow): Debt => ({ id: r.id, name: r.name, balance: Number(r.balance), apr: Number(r.apr), minPayment: Number(r.min_payment) });
const mapIncome = (r: IncomeRow): IncomeSource => ({ id: r.id, name: r.name, monthlyAmount: Number(r.monthly_amount) });
const mapBill = (r: BillRow): Bill => ({ id: r.id, name: r.name, amount: Number(r.amount), cadence: r.cadence as Cadence });
const mapTransaction = (r: TransactionRow): Transaction => ({ id: r.id, date: r.date, description: r.description, amount: Number(r.amount) });
const mapSubscription = (r: SubscriptionRow): Subscription => ({
  id: r.id,
  name: r.name,
  amount: Number(r.amount),
  cadence: r.cadence as Cadence,
  lastChargeDate: r.last_charge_date,
});
const mapSavingsGoal = (r: SavingsGoalRow): SavingsGoal => ({
  id: r.id,
  name: r.name,
  targetAmount: Number(r.target_amount),
  currentSaved: Number(r.current_saved),
  monthlyContribution: Number(r.monthly_contribution),
  targetDate: r.target_date ?? undefined,
});
const mapDebtPayment = (r: DebtPaymentRow): DebtPayment => ({ id: r.id, debtId: r.debt_id, date: r.date, amount: Number(r.amount) });
const mapBalanceSnapshot = (r: BalanceSnapshotRow): BalanceSnapshot => ({ id: r.id, date: r.date, totalBalance: Number(r.total_balance) });
const mapLumpSum = (r: LumpSumRow): LumpSum => ({ id: r.id, name: r.name, amount: Number(r.amount), date: r.date });

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Applies a snapshot of today's total debt balance whenever it changed,
 * collapsing multiple edits on the same day into a single snapshot. This is
 * what powers "actual vs. plan" progress tracking.
 */
function withAutoSnapshot(prev: AppData, next: AppData): AppData {
  const prevTotal = prev.debts.reduce((s, d) => s + d.balance, 0);
  const nextTotal = next.debts.reduce((s, d) => s + d.balance, 0);
  if (prevTotal === nextTotal) return next;

  const today = todayIso();
  const existingIndex = next.balanceSnapshots.findIndex((s) => s.date === today);
  const balanceSnapshots =
    existingIndex >= 0
      ? next.balanceSnapshots.map((s, i) => (i === existingIndex ? { ...s, totalBalance: nextTotal } : s))
      : [...next.balanceSnapshots, { id: genId(), date: today, totalBalance: nextTotal }];

  return { ...next, balanceSnapshots };
}

/**
 * Supabase-backed app data store, scoped to the signed-in user via RLS.
 * `update` takes a full-state updater (same shape pages already use) and
 * diffs prev/next to push only the rows that actually changed.
 */
export function useAppData() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AppData>(emptyAppData);
  const [hydrated, setHydrated] = useState(false);
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    (async () => {
      if (!user) {
        await Promise.resolve();
        if (cancelled) return;
        setData(emptyAppData);
        setHydrated(true);
        return;
      }

      setHydrated(false);

      const [debtsRes, incomeRes, billsRes, txRes, settingsRes, subsRes, goalsRes, paymentsRes, snapshotsRes, lumpsRes] =
        await Promise.all([
          supabase.from("debts").select("*").order("created_at"),
          supabase.from("income_sources").select("*").order("created_at"),
          supabase.from("bills").select("*").order("created_at"),
          supabase.from("transactions").select("*").order("date"),
          supabase.from("user_settings").select("*").maybeSingle(),
          supabase.from("subscriptions").select("*").order("created_at"),
          supabase.from("savings_goals").select("*").order("created_at"),
          supabase.from("debt_payments").select("*").order("date"),
          supabase.from("balance_snapshots").select("*").order("date"),
          supabase.from("lump_sums").select("*").order("date"),
        ]);

      if (cancelled) return;

      const firstError =
        debtsRes.error ||
        incomeRes.error ||
        billsRes.error ||
        txRes.error ||
        settingsRes.error ||
        subsRes.error ||
        goalsRes.error ||
        paymentsRes.error ||
        snapshotsRes.error ||
        lumpsRes.error;
      if (firstError) {
        setSyncError(
          `Couldn't load your data (${firstError.message}). Have you run the latest supabase migration in the Supabase SQL Editor yet?`
        );
      }

      const settings = settingsRes.data as SettingsRow | null;
      setData({
        debts: ((debtsRes.data as DebtRow[]) ?? []).map(mapDebt),
        income: ((incomeRes.data as IncomeRow[]) ?? []).map(mapIncome),
        bills: ((billsRes.data as BillRow[]) ?? []).map(mapBill),
        transactions: ((txRes.data as TransactionRow[]) ?? []).map(mapTransaction),
        subscriptions: ((subsRes.data as SubscriptionRow[]) ?? []).map(mapSubscription),
        savingsGoals: ((goalsRes.data as SavingsGoalRow[]) ?? []).map(mapSavingsGoal),
        debtPayments: ((paymentsRes.data as DebtPaymentRow[]) ?? []).map(mapDebtPayment),
        balanceSnapshots: ((snapshotsRes.data as BalanceSnapshotRow[]) ?? []).map(mapBalanceSnapshot),
        lumpSums: ((lumpsRes.data as LumpSumRow[]) ?? []).map(mapLumpSum),
        budget: {
          discretionaryMonthly: Number(settings?.discretionary_monthly ?? 0),
        },
        extraPayment: Number(settings?.extra_payment ?? 0),
      });
      setHydrated(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const update = useCallback(
    (updater: (prev: AppData) => AppData) => {
      if (!user) return;
      // Read/write via a ref (not the setState updater form) so this side effect
      // — syncing to Supabase — only runs once per call, even under Strict Mode's
      // double-invocation of state updater functions.
      const prev = dataRef.current;
      const next = withAutoSnapshot(prev, updater(prev));
      dataRef.current = next;
      setData(next);
      syncChanges(user.id, prev, next);
    },
    [user]
  );

  return { data, update, hydrated };
}

async function syncChanges(userId: string, prev: AppData, next: AppData) {
  const prevDebtsById = new Map(prev.debts.map((d) => [d.id, d]));
  const nextDebtIds = new Set(next.debts.map((d) => d.id));
  const addedDebts = next.debts.filter((d) => !prevDebtsById.has(d.id));
  const removedDebtIds = prev.debts.filter((d) => !nextDebtIds.has(d.id)).map((d) => d.id);
  const changedDebts = next.debts.filter((d) => {
    const p = prevDebtsById.get(d.id);
    if (!p) return false;
    return p.name !== d.name || p.balance !== d.balance || p.apr !== d.apr || p.minPayment !== d.minPayment;
  });

  const prevIncomeIds = new Set(prev.income.map((i) => i.id));
  const nextIncomeIds = new Set(next.income.map((i) => i.id));
  const addedIncome = next.income.filter((i) => !prevIncomeIds.has(i.id));
  const removedIncomeIds = prev.income.filter((i) => !nextIncomeIds.has(i.id)).map((i) => i.id);

  const prevBillsById = new Map(prev.bills.map((b) => [b.id, b]));
  const nextBillIds = new Set(next.bills.map((b) => b.id));
  const addedBills = next.bills.filter((b) => !prevBillsById.has(b.id));
  const removedBillIds = prev.bills.filter((b) => !nextBillIds.has(b.id)).map((b) => b.id);
  const changedBills = next.bills.filter((b) => {
    const p = prevBillsById.get(b.id);
    if (!p) return false;
    return p.name !== b.name || p.amount !== b.amount || p.cadence !== b.cadence;
  });

  const prevTxIds = new Set(prev.transactions.map((t) => t.id));
  const addedTx = next.transactions.filter((t) => !prevTxIds.has(t.id));
  const clearedTx = next.transactions.length === 0 && prev.transactions.length > 0;

  const prevSubIds = new Set(prev.subscriptions.map((s) => s.id));
  const nextSubIds = new Set(next.subscriptions.map((s) => s.id));
  const addedSubs = next.subscriptions.filter((s) => !prevSubIds.has(s.id));
  const removedSubIds = prev.subscriptions.filter((s) => !nextSubIds.has(s.id)).map((s) => s.id);

  const prevGoalsById = new Map(prev.savingsGoals.map((g) => [g.id, g]));
  const nextGoalIds = new Set(next.savingsGoals.map((g) => g.id));
  const addedGoals = next.savingsGoals.filter((g) => !prevGoalsById.has(g.id));
  const removedGoalIds = prev.savingsGoals.filter((g) => !nextGoalIds.has(g.id)).map((g) => g.id);
  const changedGoals = next.savingsGoals.filter((g) => {
    const p = prevGoalsById.get(g.id);
    if (!p) return false;
    return (
      p.name !== g.name ||
      p.targetAmount !== g.targetAmount ||
      p.currentSaved !== g.currentSaved ||
      p.monthlyContribution !== g.monthlyContribution ||
      p.targetDate !== g.targetDate
    );
  });

  const prevPaymentIds = new Set(prev.debtPayments.map((p) => p.id));
  const nextPaymentIds = new Set(next.debtPayments.map((p) => p.id));
  const addedPayments = next.debtPayments.filter((p) => !prevPaymentIds.has(p.id));
  const removedPaymentIds = prev.debtPayments.filter((p) => !nextPaymentIds.has(p.id)).map((p) => p.id);

  const prevSnapshotsById = new Map(prev.balanceSnapshots.map((s) => [s.id, s]));
  const nextSnapshotIds = new Set(next.balanceSnapshots.map((s) => s.id));
  const addedSnapshots = next.balanceSnapshots.filter((s) => !prevSnapshotsById.has(s.id));
  const removedSnapshotIds = prev.balanceSnapshots.filter((s) => !nextSnapshotIds.has(s.id)).map((s) => s.id);
  const changedSnapshots = next.balanceSnapshots.filter((s) => {
    const p = prevSnapshotsById.get(s.id);
    return p && p.totalBalance !== s.totalBalance;
  });

  const prevLumpIds = new Set(prev.lumpSums.map((l) => l.id));
  const nextLumpIds = new Set(next.lumpSums.map((l) => l.id));
  const addedLumps = next.lumpSums.filter((l) => !prevLumpIds.has(l.id));
  const removedLumpIds = prev.lumpSums.filter((l) => !nextLumpIds.has(l.id)).map((l) => l.id);

  const settingsChanged =
    prev.budget.discretionaryMonthly !== next.budget.discretionaryMonthly ||
    prev.extraPayment !== next.extraPayment;

  const errors: string[] = [];
  const record = (label: string, error: { message: string } | null) => {
    if (error) errors.push(`${label}: ${error.message}`);
  };

  if (addedDebts.length) {
    const { error } = await supabase
      .from("debts")
      .insert(addedDebts.map((d) => ({ id: d.id, user_id: userId, name: d.name, balance: d.balance, apr: d.apr, min_payment: d.minPayment })));
    record("adding debt", error);
  }
  if (removedDebtIds.length) {
    const { error } = await supabase.from("debts").delete().in("id", removedDebtIds);
    record("removing debt", error);
  }
  if (changedDebts.length) {
    const results = await Promise.all(
      changedDebts.map((d) =>
        supabase.from("debts").update({ name: d.name, balance: d.balance, apr: d.apr, min_payment: d.minPayment }).eq("id", d.id)
      )
    );
    const updateError = results.find((r) => r.error)?.error ?? null;
    record("updating debt", updateError);
  }

  if (addedIncome.length) {
    const { error } = await supabase
      .from("income_sources")
      .insert(addedIncome.map((i) => ({ id: i.id, user_id: userId, name: i.name, monthly_amount: i.monthlyAmount })));
    record("adding income", error);
  }
  if (removedIncomeIds.length) {
    const { error } = await supabase.from("income_sources").delete().in("id", removedIncomeIds);
    record("removing income", error);
  }

  if (addedBills.length) {
    const { error } = await supabase
      .from("bills")
      .insert(addedBills.map((b) => ({ id: b.id, user_id: userId, name: b.name, amount: b.amount, cadence: b.cadence })));
    record("adding bill", error);
  }
  if (removedBillIds.length) {
    const { error } = await supabase.from("bills").delete().in("id", removedBillIds);
    record("removing bill", error);
  }
  if (changedBills.length) {
    const results = await Promise.all(
      changedBills.map((b) => supabase.from("bills").update({ name: b.name, amount: b.amount, cadence: b.cadence }).eq("id", b.id))
    );
    const updateError = results.find((r) => r.error)?.error ?? null;
    record("updating bill", updateError);
  }

  if (clearedTx) {
    const { error } = await supabase.from("transactions").delete().eq("user_id", userId);
    record("clearing transactions", error);
  } else if (addedTx.length) {
    const { error } = await supabase
      .from("transactions")
      .insert(addedTx.map((t) => ({ id: t.id, user_id: userId, date: t.date, description: t.description, amount: t.amount })));
    record("importing transactions", error);
  }

  if (addedSubs.length) {
    const { error } = await supabase
      .from("subscriptions")
      .insert(addedSubs.map((s) => ({ id: s.id, user_id: userId, name: s.name, amount: s.amount, cadence: s.cadence, last_charge_date: s.lastChargeDate })));
    record("adding subscription", error);
  }
  if (removedSubIds.length) {
    const { error } = await supabase.from("subscriptions").delete().in("id", removedSubIds);
    record("removing subscription", error);
  }

  if (addedGoals.length) {
    const { error } = await supabase.from("savings_goals").insert(
      addedGoals.map((g) => ({
        id: g.id,
        user_id: userId,
        name: g.name,
        target_amount: g.targetAmount,
        current_saved: g.currentSaved,
        monthly_contribution: g.monthlyContribution,
        target_date: g.targetDate ?? null,
      }))
    );
    record("adding savings goal", error);
  }
  if (removedGoalIds.length) {
    const { error } = await supabase.from("savings_goals").delete().in("id", removedGoalIds);
    record("removing savings goal", error);
  }
  if (changedGoals.length) {
    const results = await Promise.all(
      changedGoals.map((g) =>
        supabase
          .from("savings_goals")
          .update({
            name: g.name,
            target_amount: g.targetAmount,
            current_saved: g.currentSaved,
            monthly_contribution: g.monthlyContribution,
            target_date: g.targetDate ?? null,
          })
          .eq("id", g.id)
      )
    );
    const updateError = results.find((r) => r.error)?.error ?? null;
    record("updating savings goal", updateError);
  }

  if (addedPayments.length) {
    const { error } = await supabase
      .from("debt_payments")
      .insert(addedPayments.map((p) => ({ id: p.id, user_id: userId, debt_id: p.debtId, date: p.date, amount: p.amount })));
    record("logging payment", error);
  }
  if (removedPaymentIds.length) {
    const { error } = await supabase.from("debt_payments").delete().in("id", removedPaymentIds);
    record("removing payment", error);
  }

  if (addedSnapshots.length) {
    const { error } = await supabase
      .from("balance_snapshots")
      .insert(addedSnapshots.map((s) => ({ id: s.id, user_id: userId, date: s.date, total_balance: s.totalBalance })));
    record("recording balance snapshot", error);
  }
  if (removedSnapshotIds.length) {
    const { error } = await supabase.from("balance_snapshots").delete().in("id", removedSnapshotIds);
    record("removing balance snapshot", error);
  }
  if (changedSnapshots.length) {
    const results = await Promise.all(
      changedSnapshots.map((s) => supabase.from("balance_snapshots").update({ total_balance: s.totalBalance }).eq("id", s.id))
    );
    const updateError = results.find((r) => r.error)?.error ?? null;
    record("updating balance snapshot", updateError);
  }

  if (addedLumps.length) {
    const { error } = await supabase
      .from("lump_sums")
      .insert(addedLumps.map((l) => ({ id: l.id, user_id: userId, name: l.name, amount: l.amount, date: l.date })));
    record("adding lump sum", error);
  }
  if (removedLumpIds.length) {
    const { error } = await supabase.from("lump_sums").delete().in("id", removedLumpIds);
    record("removing lump sum", error);
  }

  if (settingsChanged) {
    const { error } = await supabase.from("user_settings").upsert({
      user_id: userId,
      discretionary_monthly: next.budget.discretionaryMonthly,
      extra_payment: next.extraPayment,
      updated_at: new Date().toISOString(),
    });
    record("saving budget", error);
  }

  setSyncError(errors.length ? errors.join("; ") : null);
}
