"use client";

import { api } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Card, EmptyState, ErrorMessage } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";

export default function CharitySchedule() {
  const { data, error, loading, reload } = useLoad(() => api.charity.accepted());
  const sorted = [...(data?.items ?? [])].sort(
    (a, b) => new Date(a.pickup_at ?? a.offer_start).getTime() - new Date(b.pickup_at ?? b.offer_start).getTime(),
  );

  return (
    <CharityPage title="Schedule" intro="Your accepted pickups in time order. Demo data.">
      <Card title="Upcoming pickups">
        {error ? (
          <ErrorMessage message={error} onRetry={reload} />
        ) : loading ? (
          <p className="muted">Loading schedule…</p>
        ) : !sorted.length ? (
          <EmptyState title="No pickups scheduled">Accepted offers are listed here by pickup time.</EmptyState>
        ) : (
          <ol className={styles.rows}>
            {sorted.map((d) => {
              const at = d.pickup_at ?? d.offer_start;
              return (
                <li key={d.id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <p className={styles.rowTitle}>
                      <span className={styles.time}>
                        {formatDate(at)}, {formatTime(at)}
                      </span>{" "}
                      · {d.quantity} × {d.item_name}
                    </p>
                    <p className={styles.meta}>Your charity collects this. Check the food when you collect it.</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </CharityPage>
  );
}
