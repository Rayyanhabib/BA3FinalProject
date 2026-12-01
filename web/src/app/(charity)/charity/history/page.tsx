"use client";

import { api } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Card, EmptyState, ErrorMessage, StatusChip } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";

export default function CharityHistory() {
  const { data, error, loading, reload } = useLoad(() => api.charity.history());
  return (
    <CharityPage title="History" intro="Past donations your charity collected. Demo data.">
      <Card title="Past donations">
        {error ? (
          <ErrorMessage message={error} onRetry={reload} />
        ) : loading ? (
          <p className="muted">Loading history…</p>
        ) : !data?.items.length ? (
          <EmptyState title="No past donations yet">Collected donations are listed here.</EmptyState>
        ) : (
          <ul className={styles.rows}>
            {data.items.map((d) => (
              <li key={d.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <p className={styles.rowTitle}>
                    {d.quantity} × {d.item_name} <StatusChip status={d.status} />
                  </p>
                  <p className={styles.meta}>
                    {d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : formatDate(d.offer_start)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </CharityPage>
  );
}
