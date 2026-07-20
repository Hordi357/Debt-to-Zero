"use client";

import { useSyncError } from "@/lib/store";

export default function SyncErrorBanner() {
  const error = useSyncError();
  if (!error) return null;

  return (
    <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
      <div className="mx-auto max-w-5xl">{error}</div>
    </div>
  );
}
