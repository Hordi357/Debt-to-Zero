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

export type Budget = {
  essentialMonthly: number; // rent, utilities, groceries, insurance, etc.
  lifestyleMonthly: number; // dining out, entertainment, subscriptions, etc.
};

export type Transaction = {
  id: string;
  date: string; // ISO date
  description: string;
  amount: number; // negative = money out, positive = money in
};

export type PayoffStrategy = "avalanche" | "snowball";

export type SubscriptionCadence = "weekly" | "monthly" | "quarterly" | "annual";

export type Subscription = {
  id: string;
  name: string;
  amount: number;
  cadence: SubscriptionCadence;
  lastChargeDate: string; // ISO date
};

export type AppData = {
  debts: Debt[];
  income: IncomeSource[];
  budget: Budget;
  transactions: Transaction[];
  subscriptions: Subscription[];
  extraPayment: number; // additional amount beyond minimums the user wants to put toward debt each month
};

export const emptyAppData: AppData = {
  debts: [],
  income: [],
  budget: { essentialMonthly: 0, lifestyleMonthly: 0 },
  transactions: [],
  subscriptions: [],
  extraPayment: 0,
};
