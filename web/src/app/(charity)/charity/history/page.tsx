"use client";

import { api } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton, StatusChip } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { FoodPhoto } from "../_components/FoodPhoto";
import { photoFor } from "../_components/photo";
import { TZ, useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";
import type { Donation } from "@/lib/types";

const when = (d: Donation) => d.pickup_at ?? d.offer_start;
const monthKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(new Date(iso));
const monthName = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "long" }).format(new Date(iso));

export default function CharityHistory() {
  const { data, error, loading, reload } = useLoad(() => api.charity.history());
  const items = [...(data?.items ?? [])].sort((a, b) => new Date(when(b)).getTime() - new Date(when(a)).getTime());
  // "This month" is the month of the latest collection in the list.
  const latest = items.find((d) => d.status === "picked_up");
  const meals = latest
    ? items.filter((d) => d.status === "picked_up" && monthKey(when(d)) === monthKey(when(latest))).reduce((n, d) => n + d.quantity, 0)
    : 0;

  return (
    <CharityPage title="History">
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading" className={styles.list}>
          <Skeleton height={96} radius="var(--r-card)" />
          <Skeleton height={96} radius="var(--r-card)" />
        </div>
      ) : !items.length ? (
        <EmptyState title="No pickups yet" action={<Button href="/charity">See requests</Button>}>
          Collected food is listed here.
        </EmptyState>
      ) : (
        <>
          <section className={styles.hero} aria-label="Meals received">
            <span className={styles.heroNum}>{meals}</span>
            <span className={styles.heroLabel}>{latest ? `meals in ${monthName(when(latest))}` : "meals so far"}</span>
          </section>
          <ul className={styles.list}>
            {items.map((d) => (
              <li key={d.id} className={styles.row}>
                <span className={styles.rowThumb}>
                  <FoodPhoto image={photoFor(d.item_name, d.id)} />
                </span>
                <div className={styles.rowBody}>
                  <p className={styles.rowTitle}>
                    {d.quantity} × {d.item_name}
                  </p>
                  <p className={styles.meta}>{d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : formatDate(d.offer_start)}</p>
                  <StatusChip status={d.status} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </CharityPage>
  );
}
