"use client";

import { Suspense, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { PickupPanel } from "../_components/PickupPanel";
import { PickupRow } from "../_components/PickupRow";
import { TZ, dayKey, useLoad } from "../_components/useLoad";
import { useQueryId } from "../_components/useQueryId";
import styles from "../_components/charity.module.css";
import type { Donation } from "@/lib/types";

const at = (d: Donation) => d.pickup_at ?? d.offer_start;

/** The next seven calendar days in Indiana time, starting today. */
function weekFrom(now: Date): { key: string; weekday: string; num: string; label: string }[] {
  // Noon UTC on the Indiana calendar date, so adding whole days never lands on the wrong date.
  const start = new Date(`${dayKey(now.toISOString())}T12:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * 86400000);
    return {
      key: d.toISOString().slice(0, 10),
      weekday: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" }).format(d),
      num: String(d.getUTCDate()),
      label: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(d),
    };
  });
}

function Schedule() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.accepted());
  const [openId, setOpenId] = useQueryId("pickup");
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
    <CharityPage title="Schedule" backHref="/charity/accepted">
      {error ? (
        <div className={styles.narrow}>
          <ErrorMessage message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={72} radius="var(--r-card)" />
          <div style={{ height: "var(--sp-4)" }} />
          <Skeleton height={72} radius="var(--r-card)" />
        </div>
      ) : !sorted.length ? (
        <div className={styles.narrow}>
          <EmptyState title="No pickups scheduled" action={<Button href="/charity">See requests</Button>}>
            Accepted offers show up on their pickup day.
          </EmptyState>
        </div>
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
            <ol className={styles.list}>
              {todays.map((d) => (
                <PickupRow key={d.id} d={d} when={formatTime(at(d))} onOpen={() => setOpenId(d.id)} />
              ))}
            </ol>
          ) : (
            <p className="muted">No pickups this day.</p>
          )}
          {outside.length > 0 && (
            <>
              <h2 className={styles.groupTitle}>Other dates</h2>
              <ol className={styles.list}>
                {outside.map((d) => (
                  <PickupRow
                    key={d.id}
                    d={d}
                    when={`${new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric" }).format(new Date(at(d)))}, ${formatTime(at(d))}`}
                    onOpen={() => setOpenId(d.id)}
                  />
                ))}
              </ol>
            </>
          )}
        </>
      )}
      <PickupPanel
        donation={sorted.find((x) => x.id === openId) ?? null}
        onClose={() => setOpenId(null)}
        onPickedUp={(id) => setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d))}
      />
    </CharityPage>
  );
}

export default function CharitySchedule() {
  return (
    <Suspense>
      <Schedule />
    </Suspense>
  );
}
