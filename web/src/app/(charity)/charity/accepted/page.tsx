"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { Button, EmptyState, ErrorMessage, StatusChip, useToast } from "@/components/ui";
import { Icon } from "@/components/icons";
import { CharityPage } from "../_components/CharityNav";
import { CardSkeleton } from "../_components/CardSkeleton";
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
    <CharityPage title="Accepted" intro="Offers you accepted. Mark each one when you have collected it.">
      {rowError && <ErrorMessage message={rowError} />}
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <CardSkeleton />
      ) : !data?.items.length ? (
        <EmptyState
          title="Nothing to collect yet"
          action={
            <Button href="/charity">See requests</Button>
          }
        >
          Accept a request and it will wait here with its pickup time until you collect it.
        </EmptyState>
      ) : (
        <ul className={`${styles.cards} stagger`}>
          {data.items.map((d) => (
            <li key={d.id} className={styles.card}>
              <div className={styles.cardPhoto}>
                <FoodPhoto image={photoFor(d.item_name, d.id)} />
                <span className={styles.chipSlot}>
                  <StatusChip status={d.status} label="Waiting for pickup" />
                </span>
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.cardTitle}>
                  <span className={styles.qty}>{d.quantity} ×</span> {d.item_name}
                </h3>
                <div className={styles.pickupBox}>
                  <span>Pickup time</span>
                  <strong>{d.pickup_at ? `${formatDate(d.pickup_at)} at ${formatTime(d.pickup_at)}` : "Time not set"}</strong>
                </div>
                <ul className={styles.facts}>
                  <li>
                    <Icon name="check" size={20} />
                    <span>
                      At the counter, say your charity name{d.charity_name ? ` (${d.charity_name})` : ""}. There is no pickup code in this prototype.
                    </span>
                  </li>
                </ul>
                <p className={styles.howto}>Check the food when you collect it. Food safety stays with the store and your charity.</p>
                <div className={styles.cardActions}>
                  <Button className={styles.grow} disabled={busyId === d.id} onClick={() => pickedUp(d.id)}>
                    {busyId === d.id ? "Saving…" : "Mark as picked up"}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </CharityPage>
  );
}
