import { BalanceSnapshot } from "./types";

export type PaceComparison = {
  actualMonthlyPace: number | null; // avg $ balance reduction per month, from snapshot history
  projectedMonthsAtActualPace: number | null;
  hasEnoughHistory: boolean;
};

function daysBetween(a: string, b: string): number {
  return (new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24);
}

/**
 * Estimates how fast total debt has actually been declining, using the
 * earliest and latest recorded balance snapshots. Needs at least two
 * snapshots spanning a handful of days to produce a meaningful rate.
 */
export function computeActualPace(snapshots: BalanceSnapshot[]): PaceComparison {
  if (snapshots.length < 2) {
    return { actualMonthlyPace: null, projectedMonthsAtActualPace: null, hasEnoughHistory: false };
  }

  const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const days = daysBetween(first.date, last.date);

  if (days < 3) {
    return { actualMonthlyPace: null, projectedMonthsAtActualPace: null, hasEnoughHistory: false };
  }

  const totalReduction = first.totalBalance - last.totalBalance;
  const monthsElapsed = days / 30.44;
  const actualMonthlyPace = totalReduction / monthsElapsed;

  const projectedMonthsAtActualPace =
    actualMonthlyPace > 0.01 ? Math.ceil(last.totalBalance / actualMonthlyPace) : null;

  return { actualMonthlyPace, projectedMonthsAtActualPace, hasEnoughHistory: true };
}
