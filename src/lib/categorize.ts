import { Transaction } from "./types";

export type SpendingCategory =
  | "Groceries"
  | "Dining"
  | "Transport"
  | "Utilities"
  | "Entertainment"
  | "Shopping"
  | "Health"
  | "Other";

const CATEGORY_RULES: [RegExp, SpendingCategory][] = [
  [/grocery|groceries|supermarket|safeway|kroger|walmart|whole foods|trader joe|costco|aldi|publix/i, "Groceries"],
  [/restaurant|cafe|coffee|starbucks|mcdonald|chipotle|doordash|grubhub|uber ?eats|pizza|diner|bar\b/i, "Dining"],
  [/uber\b|lyft|gas station|shell|chevron|exxon|conoco|parking|transit|dmv|auto\b/i, "Transport"],
  [/electric|gas company|water|sewer|utility|utilities|internet|comcast|xfinity|at&t|verizon|t-mobile/i, "Utilities"],
  [/netflix|spotify|hulu|movie|theater|cinema|steam|xbox|playstation|concert|ticket/i, "Entertainment"],
  [/amazon|target|best buy|ebay|shop|store|mall|clothing/i, "Shopping"],
  [/pharmacy|cvs|walgreens|doctor|medical|dental|clinic|hospital|health/i, "Health"],
];

export function categorizeTransaction(description: string): SpendingCategory {
  for (const [pattern, category] of CATEGORY_RULES) {
    if (pattern.test(description)) return category;
  }
  return "Other";
}

export type CategoryTotal = {
  category: SpendingCategory;
  total: number;
  avgMonthly: number;
};

/** Breaks down spending (negative-amount transactions) by category, averaged over the months of history present. */
export function categorizeSpending(transactions: Transaction[]): CategoryTotal[] {
  const spending = transactions.filter((t) => t.amount < 0);
  if (spending.length === 0) return [];

  const monthsSpanned = new Set(spending.map((t) => t.date.slice(0, 7))).size || 1;
  const totals = new Map<SpendingCategory, number>();

  for (const t of spending) {
    const category = categorizeTransaction(t.description);
    totals.set(category, (totals.get(category) ?? 0) + Math.abs(t.amount));
  }

  return Array.from(totals.entries())
    .map(([category, total]) => ({ category, total, avgMonthly: total / monthsSpanned }))
    .sort((a, b) => b.total - a.total);
}
