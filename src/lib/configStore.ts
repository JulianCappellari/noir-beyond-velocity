"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_CONFIG, STORAGE_KEY, sanitize, type Config } from "./configurator";

/** Tiny external store: shared by the configurator and the reservation form; persisted per session. */
let state: Config = DEFAULT_CONFIG;
let hydrated = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const persist = () => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage may be blocked (private mode) — the in-memory state keeps working */
  }
};

export function hydrateConfig() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = sanitize(JSON.parse(raw));
      emit();
    }
  } catch {
    state = DEFAULT_CONFIG;
  }
}

export const getConfig = () => state;
export function setConfig(patch: Partial<Config>) {
  const next = sanitize({ ...state, ...patch });
  if (next.angle === state.angle && next.paint === state.paint && next.wheel === state.wheel) return;
  state = next;
  persist();
  emit();
}
export function resetConfig() {
  state = DEFAULT_CONFIG;
  persist();
  emit();
}
export function useConfig(): Config {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getConfig,
    () => DEFAULT_CONFIG,
  );
}
