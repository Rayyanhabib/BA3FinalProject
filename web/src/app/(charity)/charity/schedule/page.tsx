"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";
import type { Donation } from "@/lib/types";

const TZ = "Asia/Ho_Chi_Minh";
const at = (d: Donation) => d.pickup_at ?? d.offer_start;
const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));

/** The next seven calendar days in Vietnam time, starting today. */
function weekFrom(now: Date): { key: string; weekday: string; num: string; label: string }[] {
  const start = new Date(`${dayKey(now.toISOString())}T12:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * 86400000);
    return {
      key: d.toISOString().slice(0, 10),
      weekday: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" }).format(d),
      num: String(d.getUTCDate()),
      label: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(d),
    };
  });
}

function Slot({ d }: { d: Donation }) {
  return (
    <li className={styles.slot}>
      <span className={styles.slotTime}>{formatTime(at(d))}</span>
      <div className={styles.slotBody}>
        <p className={styles.slotTitle}>
          {d.quantity} × {d.item_name}
        </p>
        <p className={styles.meta}>Your charity collects this. Check the food when you collect it.</p>
      </div>
    </li>
  );
}

export default function CharitySchedule() {
  const { data, error, loading, reload } = useLoad(() => api.charity.accepted());
  const week = useMemo(() => weekFrom(new Date()), []);
  const [picked, setPicked] = useState<string | null>(null);

  const sorted = [...(data?.items ?? [])].sort((a, b) => new Date(at(a)).getTime() - new Date(at(b)).getTime());
  const byDay = new Map<string, Donation[]>();
  for (const d of sorted) byDay.set(dayKey(at(d)), [...(byDay.get(dayKey(at(d))) ?? []), d]);
  const weekKeys = new Set(week.map((w) => w.key));
  const outside = sorted.filter((d) => !weekKeys.has(dayKey(at(d))));
  const selected = picked ?? week.find((w) => byDay.has(w.key))?.key ?? week[0].key;
  const selectedDay = week.find((w) => w.key === selected) ?? week[0];
  const todays = byDay.get(selectedDay.key) ?? [];

  return (
    <CharityPage title="Schedule" intro="Your accepted pickups for the week ahead, in time order.">
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={72} radius={16} />
          <div style={{ height: "var(--sp-4)" }} />
          <Skeleton height={72} radius={16} />
        </div>
      ) : !sorted.length ? (
        <EmptyState
          title="No pickups scheduled"
          action={
            <Button href="/charity">See requests</Button>
          }
        >
          Accepted offers show up here on the day you will collect them. Accept a request to plan your week.
        </EmptyState>
      ) : (
        <>
          <ul className={styles.week} aria-label="Next seven days">
            {week.map((w) => (
              <li key={w.key}>
                <button
                  type="button"
                  className={styles.dayBtn}
                  aria-pressed={w.key === selected}
                  data-has={byDay.has(w.key)}
                  aria-label={`${w.label}, ${byDay.get(w.key)?.length ?? 0} pickups`}
                  onClick={() => setPicked(w.key)}
                >
                  <span className={styles.dayName}>{w.weekday}</span>
                  <span className={styles.dayNum}>{w.num}</span>
                  <span className={styles.dayDot} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.sectionHead}>
            <h2>{selectedDay.label}</h2>
          </div>
          {todays.length ? (
            <ol className={`${styles.list} stagger`}>
              {todays.map((d) => (
                <Slot key={d.id} d={d} />
              ))}
            </ol>
          ) : (
            <div className={styles.freeDay}>
              <p>No pickups on this day. Tap a day with a dot to see its pickups.</p>
            </div>
          )}
          {outside.length > 0 && (
            <>
              <h2 className={styles.groupTitle}>Other dates</h2>
              <ol className={styles.list}>
                {outside.map((d) => (
                  <li key={d.id} className={styles.slot}>
                    <span className={styles.slotTime}>{formatTime(at(d))}</span>
                    <div className={styles.slotBody}>
                      <p className={styles.slotTitle}>
                        {d.quantity} × {d.item_name}
                      </p>
                      <p className={styles.meta}>{new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(new Date(at(d)))}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </>
      )}
    </CharityPage>
  );
}
