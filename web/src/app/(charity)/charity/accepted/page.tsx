"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, Skeleton, StatusChip, useToast } from "@/components/ui";
import { CharityPage } from "../_components/CharityNav";
import { FoodPhoto } from "../_components/FoodPhoto";
import { photoFor } from "../_components/photo";
import { useLoad } from "../_components/useLoad";
import styles from "../_components/charity.module.css";

export default function CharityAccepted() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(() => api.charity.accepted());
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  async function pickedUp(id: number) {
    setBusyId(id);
    setRowError(null);
    try {
      await api.charity.markPickedUp(id);
      setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: Math.max(0, d.total - 1) } : d));
      toast.show("Marked as picked up. Thank you!", { tone: "success" });
    } catch (e) {
      setRowError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <CharityPage
      title="Accepted"
      actions={
        <Button variant="secondary" size="sm" href="/charity/schedule">
          Week view
        </Button>
      }
    >
      {rowError && <ErrorMessage message={rowError} />}
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading" className={styles.list}>
          <Skeleton height={104} radius="var(--r-card)" />
          <Skeleton height={104} radius="var(--r-card)" />
        </div>
      ) : !data?.items.length ? (
        <EmptyState title="Nothing to collect" action={<Button href="/charity">See requests</Button>}>
          Accepted offers wait here.
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {data.items.map((d) => (
            <li key={d.id} className={`${styles.row} ${styles.rowWithAction}`}>
              <span className={styles.rowThumb}>
                <FoodPhoto image={photoFor(d.item_name, d.id)} />
              </span>
              <div className={styles.rowBody}>
                <p className={styles.rowTitle}>
                  {d.quantity} × {d.item_name}
                </p>
                <p className={styles.pickup}>{d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : "Time not set"}</p>
                <StatusChip status={d.status} label="Waiting" />
              </div>
              <div className={styles.rowAction}>
                <Button block disabled={busyId === d.id} onClick={() => pickedUp(d.id)}>
                  {busyId === d.id ? "Saving…" : "Picked up"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </CharityPage>
  );
}
