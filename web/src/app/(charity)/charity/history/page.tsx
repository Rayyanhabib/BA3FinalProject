"use client";

import { Suspense } from "react";
import { api } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { PickupPanel } from "../_components/PickupPanel";
import { PickupRow } from "../_components/PickupRow";
import { TZ, useLoad } from "../_components/useLoad";
import { useQueryId } from "../_components/useQueryId";
import styles from "../_components/charity.module.css";
import type { Donation } from "@/lib/types";

const when = (d: Donation) => d.pickup_at ?? d.offer_start;
const monthKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(new Date(iso));
const monthName = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "long" }).format(new Date(iso));

function History() {
  const { data, error, loading, reload } = useLoad(() => api.charity.history());
  const [openId, setOpenId] = useQueryId("pickup");
  const items = [...(data?.items ?? [])].sort((a, b) => new Date(when(b)).getTime() - new Date(when(a)).getTime());
  // "This month" is the month of the latest collection in the list.
  const latest = items.find((d) => d.status === "picked_up");
  const meals = latest
    ? items.filter((d) => d.status === "picked_up" && monthKey(when(d)) === monthKey(when(latest))).reduce((n, d) => n + d.quantity, 0)
    : 0;

  return (
    <CharityPage title="History">
      {error ? (
        <div className={styles.narrow}>
          <ErrorMessage message={error} onRetry={reload} />
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading" className={styles.list}>
          <Skeleton height={96} radius="var(--r-card)" />
          <Skeleton height={96} radius="var(--r-card)" />
        </div>
      ) : !items.length ? (
        <div className={styles.narrow}>
          <EmptyState title="No pickups yet" action={<Button href="/charity">See requests</Button>}>
            Collected food is listed here.
          </EmptyState>
        </div>
      ) : (
        <>
          <section className={styles.hero} aria-label="Meals received">
            <span className={styles.heroNum}>{meals}</span>
            <span className={styles.heroLabel}>{latest ? `meals in ${monthName(when(latest))}` : "meals so far"}</span>
          </section>
          <ul className={styles.list}>
            {items.map((d) => (
              <PickupRow
                key={d.id}
                d={d}
                when={d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : formatDate(d.offer_start)}
                onOpen={() => setOpenId(d.id)}
              />
            ))}
          </ul>
        </>
      )}
      <PickupPanel donation={items.find((x) => x.id === openId) ?? null} onClose={() => setOpenId(null)} onPickedUp={() => undefined} />
    </CharityPage>
  );
}

export default function CharityHistory() {
  return (
    <Suspense>
      <History />
    </Suspense>
  );
}
