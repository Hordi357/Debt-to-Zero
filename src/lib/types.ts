export type Debt = {
  id: string;
  name: string;
  balance: number;
  apr: number; // annual percentage rate, e.g. 19.99
  minPayment: number;
};

export type IncomeSource = {
  id: string;
  name: string;
  monthlyAmount: number;
};

export type Cadence = "weekly" | "monthly" | "quarterly" | "annual";

export type Bill = {
  id: string;
  name: string; // rent/mortgage, utilities, insurance, phone, etc.
  amount: number;
  cadence: Cadence;
};

export type Budget = {
  discretionaryMonthly: number; // catch-all for cash spending not worth itemizing (dining out, misc purchases)
};

export type Transaction = {
  id: string;
  date: string; // ISO date
  description: string;
  amount: number; // negative = money out, positive = money in
};

export type PayoffStrategy = "avalanche" | "snowball";

export type Subscription = {
  id: string;
  name: string;
  amount: number;
  cadence: Cadence;
  lastChargeDate: string; // ISO date
};

export type SavingsGoal = {
  id: string;
  name: string; // e.g. "Italy Trip"
  targetAmount: number;
  currentSaved: number;
  monthlyContribution: number;
  targetDate?: string; // optional ISO date, e.g. departure date
};

export type DebtPayment = {
  id: string;
  debtId: string;
  date: string; // ISO date
  amount: number;
};

export type BalanceSnapshot = {
  id: string;
  date: string; // ISO date
  totalBalance: number;
};

export type LumpSum = {
  id: string;
  name: string; // e.g. "Tax refund", "Bonus"
  amount: number;
  date: string; // ISO date the lump sum lands / gets applied
};

export type AppData = {
  debts: Debt[];
  income: IncomeSource[];
  bills: Bill[];
  budget: Budget;
  transactions: Transaction[];
  subscriptions: Subscription[];
  savingsGoals: SavingsGoal[];
  debtPayments: DebtPayment[];
  balanceSnapshots: BalanceSnapshot[];
  lumpSums: LumpSum[];
  extraPayment: number; // additional amount beyond minimums the user wants to put toward debt each month
};

export const emptyAppData: AppData = {
  debts: [],
  income: [],
  bills: [],
  budget: { discretionaryMonthly: 0 },
  transactions: [],
  subscriptions: [],
  savingsGoals: [],
  debtPayments: [],
  balanceSnapshots: [],
  lumpSums: [],
  extraPayment: 0,
};
