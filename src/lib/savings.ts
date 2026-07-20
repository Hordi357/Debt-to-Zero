import { SavingsGoal } from "./types";

export type GoalProjection = {
  remaining: number;
  progressPct: number; // 0-100, capped
  monthsToGoal: number | null; // null if unreachable (no contribution) or already met
  reached: boolean;
};

export function projectGoal(goal: SavingsGoal): GoalProjection {
  const remaining = Math.max(0, goal.targetAmount - goal.currentSaved);
  const reached = remaining <= 0;
  const progressPct = goal.targetAmount > 0 ? Math.min(100, (goal.currentSaved / goal.targetAmount) * 100) : 0;
  const monthsToGoal = reached ? 0 : goal.monthlyContribution > 0 ? Math.ceil(remaining / goal.monthlyContribution) : null;

  return { remaining, progressPct, monthsToGoal, reached };
}
