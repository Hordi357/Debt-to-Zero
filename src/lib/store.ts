"use client";

import { useCallback, useSyncExternalStore } from "react";
import { AppData, emptyAppData } from "./types";

const STORAGE_KEY = "debtplanner:data:v1";

let currentData: AppData = emptyAppData;
let initialized = false;
const listeners = new Set<() => void>();

function ensureInitialized() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) currentData = { ...emptyAppData, ...JSON.parse(raw) };
  } catch {
    currentData = emptyAppData;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getDataSnapshot(): AppData {
  ensureInitialized();
  return currentData;
}

function getServerDataSnapshot(): AppData {
  return emptyAppData;
}

function getHydratedSnapshot(): boolean {
  ensureInitialized();
  return initialized;
}

function setData(next: AppData) {
  currentData = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  listeners.forEach((l) => l());
}

/**
 * Local-storage backed app data store. Swap the internals of this hook for a
 * Supabase-backed implementation later without changing call sites.
 */
export function useAppData() {
  const data = useSyncExternalStore(subscribe, getDataSnapshot, getServerDataSnapshot);
  const hydrated = useSyncExternalStore(subscribe, getHydratedSnapshot, () => false);

  const update = useCallback((updater: (prev: AppData) => AppData) => {
    setData(updater(currentData));
  }, []);

  return { data, update, hydrated };
}

export function genId() {
  return Math.random().toString(36).slice(2, 10);
}
