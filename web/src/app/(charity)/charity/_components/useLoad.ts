"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";

/** Loads data once on mount; `reload` fetches again, `setData` applies a change a page just made. */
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

const TZ = "Asia/Ho_Chi_Minh";

/** An ISO time as a datetime-local value ("2026-12-02T21:00") in Vietnam time. */
export function toLocalInput(iso: string): string {
  const text = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
  return text.replace(" ", "T");
}

/** A datetime-local value in Vietnam time as an ISO string. */
export function fromLocalInput(local: string): string {
  return `${local}:00+07:00`;
}
