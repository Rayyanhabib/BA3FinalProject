"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { altFor } from "@/lib/images";
import { Button, Drawer, ErrorMessage, StatusChip, useToast } from "@/components/ui";
import { photoFor } from "./photo";
import type { Donation } from "@/lib/types";
import styles from "./charity.module.css";

/** Right-side panel for one pickup. Waiting pickups get a "Picked up" button in the footer. */
export function PickupPanel({
  donation,
  onClose,
  onPickedUp,
}: {
  donation: Donation | null;
  onClose: () => void;
  onPickedUp: (id: number) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = donation;
  const photo = d ? photoFor(d.item_name, d.id) : null;
  const waiting = d?.status === "accepted";

  async function markPickedUp() {
    if (!d) return;
    setBusy(true);
    setError(null);
    try {
      await api.charity.markPickedUp(d.id);
      toast.show("Marked as picked up. Thank you!", { tone: "success" });
      onPickedUp(d.id);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={!!d}
      onClose={onClose}
      title="Pickup"
      width="480px"
      footer={
        waiting ? (
          <div className={styles.footerActions} data-role="charity">
            <Button onClick={markPickedUp} disabled={busy}>
              {busy ? "Saving…" : "Picked up"}
            </Button>
          </div>
        ) : undefined
      }
    >
      {d && photo && (
        <div data-role="charity" className={styles.detail}>
          {error && <ErrorMessage message={error} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.bigPhoto} src={photo.path} alt={altFor(photo)} />
          <p className={styles.when}>{d.pickup_at ? `${formatDate(d.pickup_at)}, ${formatTime(d.pickup_at)}` : "Time not set"}</p>
          <h3 className={styles.detailName}>
            {d.quantity} × {d.item_name}
          </h3>
          <p>
            <StatusChip status={d.status} label={waiting ? "Waiting for pickup" : undefined} />
          </p>
          <p className={styles.meta}>Offer window: {formatWindow(d.offer_start, d.offer_end)}</p>
          {d.charity_name && <p className={styles.meta}>For {d.charity_name}</p>}
        </div>
      )}
    </Drawer>
  );
}
