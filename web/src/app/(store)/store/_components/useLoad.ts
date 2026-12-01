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

const ZONE = "America/Indiana/Indianapolis";

/** Offset of the store time zone from UTC at a given moment, in minutes (-300 in winter, -240 in summer). */
function zoneOffsetMinutes(utcMs: number): number {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, timeZoneName: "longOffset" })
    .formatToParts(new Date(utcMs))
    .find((p) => p.type === "timeZoneName")?.value;
  const m = part?.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

function offsetText(minutes: number): string {
  const abs = Math.abs(minutes);
  return `${minutes < 0 ? "-" : "+"}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/**
 * Turns a date-time-local value ("2026-12-02T19:30") into an ISO string with the Eastern time offset
 * for that moment ("2026-12-02T19:30:00-05:00"). Daylight saving is handled by the time zone database.
 */
export function toIso(local: string): string {
  const withSeconds = local.length === 16 ? `${local}:00` : local;
  const asUtc = Date.parse(`${withSeconds}Z`);
  let offset = zoneOffsetMinutes(asUtc);
  const second = zoneOffsetMinutes(asUtc - offset * 60000);
  if (second !== offset) offset = second;
  return `${withSeconds}${offsetText(offset)}`;
}

/** Today's date (Eastern time) plus a time, as a date-time-local value. */
export function todayAt(time: string): string {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date());
  return `${d}T${time}`;
}

/** The current moment as an ISO string with the Eastern time offset. */
export function nowIso(): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return toIso(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`);
}

/** "17:30" as "5:30 PM". */
export function clock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
