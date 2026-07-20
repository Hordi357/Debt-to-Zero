import { AppData } from "./types";
import { monthlyEquivalent } from "./recurring";

export function totalMonthlyIncome(data: AppData): number {
  return data.income.reduce((s, i) => s + i.monthlyAmount, 0);
}

export function totalMonthlyBills(data: AppData): number {
  return data.bills.reduce((s, b) => s + monthlyEquivalent(b.amount, b.cadence), 0);
}

export function totalMonthlySubscriptions(data: AppData): number {
  return data.subscriptions.reduce((s, sub) => s + monthlyEquivalent(sub.amount, sub.cadence), 0);
}

export function totalMonthlyDebtMinimums(data: AppData): number {
  return data.debts.reduce((s, d) => s + d.minPayment, 0);
}

export function totalMonthlySavings(data: AppData): number {
  return data.savingsGoals.reduce((s, g) => s + g.monthlyContribution, 0);
}

/** Income minus bills, subscriptions, discretionary spending, savings contributions, and debt minimums. */
export function availableForDebt(data: AppData): number {
  const available =
    totalMonthlyIncome(data) -
    totalMonthlyBills(data) -
    totalMonthlySubscriptions(data) -
    data.budget.discretionaryMonthly -
    totalMonthlySavings(data) -
    totalMonthlyDebtMinimums(data);
  return Math.max(0, available);
}
