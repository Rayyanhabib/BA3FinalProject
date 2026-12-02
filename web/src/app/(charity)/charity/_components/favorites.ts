"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "mt2.partner.favorites.v1";
const listeners = new Set<() => void>();
let memory: number[] | null = null;

function read(): number[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x)) : [];
  } catch {
    return [];
  }
}

function current(): number[] {
  if (memory === null) memory = read();
  return memory;
}

/** Favorite store ids for the community partner pages, saved in localStorage (kept in memory if storage is blocked). */
export function useFavorites() {
  const [ids, setIds] = useState<number[]>([]);

  useEffect(() => {
    const sync = () => setIds(current());
    const onStorage = () => {
      memory = read();
      sync();
    };
    sync();
    listeners.add(sync);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = useCallback((storeId: number) => {
    const now = current();
    memory = now.includes(storeId) ? now.filter((x) => x !== storeId) : [...now, storeId];
    try {
      window.localStorage.setItem(KEY, JSON.stringify(memory));
    } catch {
      // Storage can be blocked; the choice then lasts until the page closes.
    }
    listeners.forEach((l) => l());
  }, []);

  return { ids, isFavorite: (storeId: number) => ids.includes(storeId), toggle };
}
