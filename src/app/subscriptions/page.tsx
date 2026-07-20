"use client";

import { useMemo } from "react";
import { useAppData, genId } from "@/lib/store";
import { detectSubscriptions } from "@/lib/subscriptions";
import { monthlyEquivalent } from "@/lib/recurring";
import { Subscription } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

export default function SubscriptionsPage() {
  const { data, update, hydrated } = useAppData();

  const detected = useMemo(() => detectSubscriptions(data.transactions), [data.transactions]);

  const trackedNames = useMemo(
    () => new Set(data.subscriptions.map((s) => s.name.toLowerCase())),
    [data.subscriptions]
  );
  const untracked = detected.filter((d) => !trackedNames.has(d.name.toLowerCase()));

  const totalMonthly = data.subscriptions.reduce((sum, s) => sum + monthlyEquivalent(s.amount, s.cadence), 0);

  function trackSubscription(d: (typeof detected)[number]) {
    const sub: Subscription = {
      id: genId(),
      name: d.name,
      amount: d.amount,
      cadence: d.cadence,
      lastChargeDate: d.lastChargeDate,
    };
    update((prev) => ({ ...prev, subscriptions: [...prev.subscriptions, sub] }));
  }

  function removeSubscription(id: string) {
    update((prev) => ({ ...prev, subscriptions: prev.subscriptions.filter((s) => s.id !== id) }));
  }

  if (!hydrated) return null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Subscriptions</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Scanned from your imported transactions for recurring charges — same merchant, consistent amount,
          regular interval.
        </p>
      </div>

      {data.transactions.length === 0 && (
        <p className="text-sm text-black/50 dark:text-white/50">
          Import bank statements on the Import Statements page first — subscriptions are detected from your
          transaction history.
        </p>
      )}

      {untracked.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
            Potential subscriptions found
          </h2>
          <ul className="flex flex-col gap-2">
            {untracked.map((d) => (
              <li
                key={d.key}
                className="flex items-center justify-between rounded-lg border border-black/10 p-3 dark:border-white/10"
              >
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="text-xs text-black/50 dark:text-white/50">
                    {formatCurrency(d.amount)} / {d.cadence} · seen {d.occurrences}x · last on {d.lastChargeDate}
                  </p>
                </div>
                <button
                  onClick={() => trackSubscription(d)}
                  className="rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background"
                >
                  Track this
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
            Tracked subscriptions
          </h2>
          {data.subscriptions.length > 0 && (
            <p className="text-sm font-medium">{formatCurrency(totalMonthly)}/mo total</p>
          )}
        </div>

        {data.subscriptions.length === 0 ? (
          <p className="text-sm text-black/50 dark:text-white/50">
            Nothing tracked yet. Import statements to detect recurring charges, or check back after adding more
            transaction history.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
            <table className="w-full text-sm">
              <thead className="bg-black/5 text-left dark:bg-white/5">
                <tr>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Amount</th>
                  <th className="px-4 py-2 font-medium">Cadence</th>
                  <th className="px-4 py-2 font-medium">Monthly equiv.</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {data.subscriptions.map((s) => (
                  <tr key={s.id} className="border-t border-black/10 dark:border-white/10">
                    <td className="px-4 py-2">{s.name}</td>
                    <td className="px-4 py-2">{formatCurrency(s.amount)}</td>
                    <td className="px-4 py-2 capitalize">{s.cadence}</td>
                    <td className="px-4 py-2">{formatCurrency(monthlyEquivalent(s.amount, s.cadence))}</td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() => removeSubscription(s.id)}
                        className="text-xs text-red-600 hover:underline dark:text-red-400"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
