import { SubscriptionCadence, Transaction } from "./types";

export type DetectedSubscription = {
  key: string;
  name: string;
  amount: number;
  cadence: SubscriptionCadence;
  occurrences: number;
  lastChargeDate: string;
};

const NOISE_WORDS = new Set([
  "pos",
  "debit",
  "purchase",
  "payment",
  "recurring",
  "autopay",
  "web",
  "online",
  "the",
  "inc",
  "llc",
  "co",
  "card",
  "ach",
]);

function normalizeDescription(desc: string): string {
  return desc
    .toLowerCase()
    .replace(/\d+/g, " ")
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !NOISE_WORDS.has(word))
    .join(" ")
    .trim();
}

const KNOWN_MERCHANTS: [RegExp, string][] = [
  [/netflix/, "Netflix"],
  [/spotify/, "Spotify"],
  [/\bhulu\b/, "Hulu"],
  [/disney/, "Disney+"],
  [/amazon prime|amzn prime|prime video/, "Amazon Prime"],
  [/\bhbo\b|hbomax/, "HBO Max"],
  [/youtube/, "YouTube Premium"],
  [/apple\.?com|apple bill|apple services/, "Apple"],
  [/adobe/, "Adobe"],
  [/dropbox/, "Dropbox"],
  [/\bxbox\b/, "Xbox"],
  [/playstation|sony interactive/, "PlayStation"],
  [/planet fitness/, "Planet Fitness"],
  [/nytimes|new york times/, "NY Times"],
  [/audible/, "Audible"],
  [/icloud/, "iCloud"],
  [/paramount/, "Paramount+"],
  [/peacock/, "Peacock"],
  [/sirius ?xm/, "SiriusXM"],
  [/linkedin/, "LinkedIn Premium"],
  [/github/, "GitHub"],
  [/chatgpt|openai/, "OpenAI"],
];

function prettifyName(normalized: string, original: string): string {
  for (const [pattern, name] of KNOWN_MERCHANTS) {
    if (pattern.test(normalized)) return name;
  }
  if (!normalized) return original.trim();
  return normalized
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function daysBetween(a: string, b: string): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / msPerDay);
}

function median(nums: number[]): number {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function classifyCadence(avgIntervalDays: number): SubscriptionCadence | null {
  if (avgIntervalDays >= 5 && avgIntervalDays <= 10) return "weekly";
  if (avgIntervalDays >= 25 && avgIntervalDays <= 35) return "monthly";
  if (avgIntervalDays >= 80 && avgIntervalDays <= 100) return "quarterly";
  if (avgIntervalDays >= 350 && avgIntervalDays <= 380) return "annual";
  return null;
}

/**
 * Groups spending transactions by normalized merchant description and flags
 * groups with a consistent amount and a regular interval (weekly/monthly/
 * quarterly/annual) as likely recurring subscriptions.
 */
export function detectSubscriptions(transactions: Transaction[]): DetectedSubscription[] {
  const groups = new Map<string, { description: string; date: string; amount: number }[]>();

  for (const t of transactions) {
    if (t.amount >= 0) continue;
    const key = normalizeDescription(t.description);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push({ description: t.description, date: t.date, amount: t.amount });
  }

  const results: DetectedSubscription[] = [];

  for (const [key, group] of groups) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date));

    const amounts = sorted.map((t) => Math.abs(t.amount));
    const medianAmount = median(amounts);
    if (medianAmount <= 0) continue;
    const amountsConsistent = amounts.every((a) => Math.abs(a - medianAmount) / medianAmount <= 0.1);
    if (!amountsConsistent) continue;

    const intervals: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      intervals.push(daysBetween(sorted[i - 1].date, sorted[i].date));
    }
    const avgInterval = intervals.reduce((s, d) => s + d, 0) / intervals.length;
    const cadence = classifyCadence(avgInterval);
    if (!cadence) continue;

    results.push({
      key,
      name: prettifyName(key, sorted[sorted.length - 1].description),
      amount: Math.round(medianAmount * 100) / 100,
      cadence,
      occurrences: sorted.length,
      lastChargeDate: sorted[sorted.length - 1].date,
    });
  }

  return results.sort((a, b) => b.amount - a.amount);
}

export function monthlyEquivalent(amount: number, cadence: SubscriptionCadence): number {
  switch (cadence) {
    case "weekly":
      return amount * 4.345;
    case "monthly":
      return amount;
    case "quarterly":
      return amount / 3;
    case "annual":
      return amount / 12;
  }
}
