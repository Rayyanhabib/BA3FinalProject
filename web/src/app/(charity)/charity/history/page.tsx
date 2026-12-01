"use client";

import { api } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton, StatusChip } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { FoodPhoto } from "../_components/FoodPhoto";
import { photoFor } from "../_components/photo";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";
import type { Donation } from "@/lib/types";

const TZ = "Asia/Ho_Chi_Minh";
const when = (d: Donation) => d.pickup_at ?? d.offer_start;
const monthKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(new Date(iso));
const monthName = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "long" }).format(new Date(iso));

export default function CharityHistory() {
  const { data, error, loading, reload } = useLoad(() => api.charity.history());
  const items = [...(data?.items ?? [])].sort((a, b) => new Date(when(b)).getTime() - new Date(when(a)).getTime());
  // "This month" is the month of the latest collection in the list.
  const latest = items.find((d) => d.status === "picked_up");
  const meals = latest
    ? items.filter((d) => d.status === "picked_up" && monthKey(when(d)) === monthKey(when(latest))).reduce((n, d) => n + d.quantity, 0)
    : 0;

  return (
    <CharityPage title="History" intro="Past donations your charity collected.">
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading">
          <Skeleton height={176} radius={32} />
          <div style={{ height: "var(--sp-4)" }} />
          <Skeleton height={88} radius={24} />
        </div>
      ) : !items.length ? (
        <EmptyState
          title="No past donations yet"
          action={
            <Button href="/charity">See requests</Button>
          }
        >
          Once you collect food, it is listed here, together with how many meals your charity received.
        </EmptyState>
      ) : (
        <>
          <section className={styles.hero} aria-label="Meals received">
            <span className={styles.heroNum}>{meals}</span>
            <span className={styles.heroLabel}>{latest ? `meals received in ${monthName(when(latest))}` : "meals received so far"}</span>
            <p className={styles.heroNote}>Thank you for collecting food that would otherwise go to waste. Numbers come from the sample data in this prototype.</p>
          </section>
          <div className={styles.sectionHead}>
            <h2>Past donations</h2>
          </div>
          <ul className={`${styles.list} stagger`}>
            {items.map((d) => (
              <li key={d.id} className={styles.item}>
                <span className={styles.itemThumb}>
                  <FoodPhoto image={photoFor(d.item_name, d.id)} />
                </span>
                <div className={styles.itemBody}>
                  <p className={styles.itemTitle}>
                    {d.quantity} × {d.item_name} <StatusChip status={d.status} />
                  </p>
                  <p className={styles.meta}>
                    {d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : formatDate(d.offer_start)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </CharityPage>
  );
}
