"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";

/** Loads data once on mount; `reload` fetches again, `setData` lets a page apply a change it just made. */
export function useLoad<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetcher()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      })
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}

/** Turns a date-time-local value ("2026-12-02T19:30") into an ISO string in Vietnam time. */
export function toIso(local: string): string {
  return `${local}:00+07:00`;
}

/** Today's date plus a time, as a date-time-local value in Vietnam time. */
export function todayAt(time: string): string {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  return `${d}T${time}`;
}
