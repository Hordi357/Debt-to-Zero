import { Debt, LumpSum, PayoffStrategy } from "./types";

export type MonthSnapshot = {
  month: number;
  totalBalance: number;
  totalInterestPaidToDate: number;
};

export type PayoffResult = {
  strategy: PayoffStrategy;
  months: number;
  totalInterestPaid: number;
  payoffOrder: string[]; // debt names in the order they get fully paid off
  schedule: MonthSnapshot[];
  feasible: boolean; // false if minimum payments alone exceed what's available
};

const MAX_MONTHS = 600; // 50-year safety cap against runaway simulations

function orderDebts(debts: Debt[], strategy: PayoffStrategy): Debt[] {
  const copy = [...debts];
  if (strategy === "avalanche") {
    return copy.sort((a, b) => b.apr - a.apr);
  }
  return copy.sort((a, b) => a.balance - b.balance);
}

/** Number of whole calendar months from today until `dateStr`, floored at 1 (the first simulated month). */
function monthOffsetFromToday(dateStr: string): number {
  const today = new Date();
  const target = new Date(dateStr);
  const months = (target.getFullYear() - today.getFullYear()) * 12 + (target.getMonth() - today.getMonth());
  return Math.max(1, months);
}

export function simulatePayoff(
  debts: Debt[],
  extraPayment: number,
  strategy: PayoffStrategy,
  lumpSums: LumpSum[] = []
): PayoffResult {
  const working = orderDebts(debts, strategy).map((d) => ({ ...d }));

  if (working.length === 0) {
    return {
      strategy,
      months: 0,
      totalInterestPaid: 0,
      payoffOrder: [],
      schedule: [],
      feasible: true,
    };
  }

  const lumpByMonth = new Map<number, number>();
  for (const lump of lumpSums) {
    const m = monthOffsetFromToday(lump.date);
    lumpByMonth.set(m, (lumpByMonth.get(m) ?? 0) + lump.amount);
  }

  const schedule: MonthSnapshot[] = [];
  const payoffOrder: string[] = [];
  let totalInterestPaid = 0;
  let month = 0;
  let extraPool = extraPayment;

  while (working.some((d) => d.balance > 0.005) && month < MAX_MONTHS) {
    month++;

    for (const debt of working) {
      if (debt.balance <= 0) continue;
      const monthlyRate = debt.apr / 100 / 12;
      const interest = debt.balance * monthlyRate;
      totalInterestPaid += interest;
      debt.balance += interest;
    }

    for (const debt of working) {
      if (debt.balance <= 0) continue;
      const payment = Math.min(debt.minPayment, debt.balance);
      debt.balance -= payment;
    }

    let availableExtra = extraPool + (lumpByMonth.get(month) ?? 0);

    for (const debt of working) {
      if (debt.balance <= 0.005 || availableExtra <= 0) continue;
      const payment = Math.min(availableExtra, debt.balance);
      debt.balance -= payment;
      availableExtra -= payment;
    }

    for (const debt of working) {
      if (debt.balance <= 0.005 && debt.balance > -1 && !payoffOrder.includes(debt.name)) {
        debt.balance = 0;
        payoffOrder.push(debt.name);
        extraPool += debt.minPayment; // snowball freed-up minimum into extra pool
      }
    }

    schedule.push({
      month,
      totalBalance: Math.max(0, working.reduce((s, d) => s + d.balance, 0)),
      totalInterestPaidToDate: totalInterestPaid,
    });
  }

  return {
    strategy,
    months: month,
    totalInterestPaid,
    payoffOrder,
    schedule,
    feasible: month < MAX_MONTHS,
  };
}

export function compareStrategies(debts: Debt[], extraPayment: number, lumpSums: LumpSum[] = []) {
  return {
    avalanche: simulatePayoff(debts, extraPayment, "avalanche", lumpSums),
    snowball: simulatePayoff(debts, extraPayment, "snowball", lumpSums),
  };
}
