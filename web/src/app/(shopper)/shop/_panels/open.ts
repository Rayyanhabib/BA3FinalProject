"use client";

import { useRouter } from "next/navigation";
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

/** Opening a panel adds a history entry, so back closes it and reload or a shared link reopens it. */
export function useOpenPanel() {
  const router = useRouter();
  return useCallback((kind: PanelKind, id: number | string) => router.push(withPanel(kind, id), { scroll: false }), [router]);
}

export function useClosePanel() {
  const router = useRouter();
  return useCallback(() => router.replace(withPanel(null), { scroll: false }), [router]);
}
