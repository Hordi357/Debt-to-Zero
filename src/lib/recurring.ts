import { Cadence } from "./types";

/** Converts a recurring amount at a given cadence into its monthly equivalent. */
export function monthlyEquivalent(amount: number, cadence: Cadence): number {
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
