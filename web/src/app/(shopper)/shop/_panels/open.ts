"use client";

import { useCallback } from "react";

export type PanelKind = "item" | "store" | "order";
const KEYS: PanelKind[] = ["item", "store", "order"];

/** The URL with one panel open (or none), keeping the rest of the query. Read at click time, so no Suspense is needed. */
function withPanel(kind: PanelKind | null, id?: number | string): string {
  const sp = new URLSearchParams(window.location.search);
  for (const k of KEYS) sp.delete(k);
  if (kind && id !== undefined) sp.set(kind, String(id));
  const qs = sp.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
}

/**
 * Opening a panel adds a history entry, so back closes it and reload or a shared link reopens it. It uses the browser
 * history directly (Next.js keeps `useSearchParams` in sync), so the page behind is not navigated or re-rendered.
 */
export function useOpenPanel() {
  return useCallback((kind: PanelKind, id: number | string) => window.history.pushState(null, "", withPanel(kind, id)), []);
}

export function useClosePanel() {
  return useCallback(() => window.history.replaceState(null, "", withPanel(null)), []);
}
