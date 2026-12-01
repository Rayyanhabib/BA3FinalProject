"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, StatusChip } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";

export default function CharityAccepted() {
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.accepted());
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  async function pickedUp(id: number) {
    setBusyId(id);
    setRowError(null);
    try {
      await api.charity.markPickedUp(id);
      setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d));
    } catch (e) {
      setRowError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <CharityPage title="Accepted" intro="Offers you accepted. Mark each one when you have collected it. Demo data.">
      <Card title="Waiting for pickup">
        {rowError && <ErrorMessage message={rowError} />}
        {error ? (
          <ErrorMessage message={error} onRetry={reload} />
        ) : loading ? (
          <p className="muted">Loading accepted pickups…</p>
        ) : !data?.items.length ? (
          <EmptyState title="Nothing accepted yet">Accept a request and it will wait here until you collect it.</EmptyState>
        ) : (
          <ul className={styles.rows}>
            {data.items.map((d) => (
              <li key={d.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <p className={styles.rowTitle}>
                    {d.quantity} × {d.item_name} <StatusChip status={d.status} />
                  </p>
                  <p className={styles.meta}>
                    Pickup {d.pickup_at ? `${formatDate(d.pickup_at)} at ${formatTime(d.pickup_at)}` : "time not set"}
                  </p>
                </div>
                <Button disabled={busyId === d.id} onClick={() => pickedUp(d.id)}>
                  {busyId === d.id ? "Saving…" : "Mark as picked up"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </CharityPage>
  );
}
