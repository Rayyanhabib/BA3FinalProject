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

/** Pickups are in Indiana, which follows Eastern time (UTC-5 in winter, UTC-4 in summer). */
export const TZ = "America/Indiana/Indianapolis";

const wall = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** The wall-clock time in Indiana for an instant, read as if it were UTC. */
function wallAsUtc(ms: number): number {
  const p: Record<string, number> = {};
  for (const part of wall.formatToParts(new Date(ms))) if (part.type !== "literal") p[part.type] = Number(part.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
}

/** Minutes Indiana is ahead of UTC at an instant (-300 in winter, -240 in summer). */
function offsetMinutes(ms: number): number {
  return Math.round((wallAsUtc(ms) - Math.floor(ms / 1000) * 1000) / 60000);
}

/** The calendar day ("2026-12-02") of an ISO time in Indiana. */
export function dayKey(iso: string): string {
  return wall.format(new Date(iso)).slice(0, 10);
}

/** An ISO time as a datetime-local value ("2026-12-02T17:00") in Indiana time. */
export function toLocalInput(iso: string): string {
  const [date, time] = wall.format(new Date(iso)).split(", ");
  return `${date}T${time.slice(0, 5)}`;
}

/** A datetime-local value in Indiana time as an ISO string with the right offset, for example "2026-12-02T17:00:00-05:00". */
export function fromLocalInput(local: string): string {
  const guess = Date.parse(`${local}:00Z`);
  // Two passes settle the offset when the time is close to a daylight saving change.
  const off = offsetMinutes(guess - offsetMinutes(guess) * 60000);
  const abs = Math.abs(off);
  const sign = off < 0 ? "-" : "+";
  return `${local}:00${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}
