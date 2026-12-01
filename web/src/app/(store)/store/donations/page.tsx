"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { BottomSheet, Button, EmptyState, ErrorMessage, Skeleton, Stepper, StepHeader, StatusChip, useToast } from "@/components/ui";
import { ItemPhoto } from "../_components/ItemPhoto";
import { photoFor } from "../_components/pickPhoto";
import { StorePage } from "../_components/StorePage";
import { toIso, todayAt, useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { Donation } from "@/lib/types";

const PROGRESS = ["Offered", "Accepted", "Picked up"];
const STEP_OF: Record<string, number> = { offered: 0, accepted: 1, picked_up: 2 };
const WINDOWS = [
  { start: "21:00", end: "22:30" },
  { start: "20:30", end: "22:00" },
  { start: "21:30", end: "23:00" },
];

function OfferSheet({ open, onClose, onOffered }: { open: boolean; onClose: () => void; onOffered: (d: Donation) => void }) {
  const toast = useToast();
  const items = useLoad(() => api.store.items({}));
  const [itemId, setItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [start, setStart] = useState("21:00");
  const [end, setEnd] = useState("22:30");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!itemId) return setError("Tap the item you want to offer.");
    if (!start || !end || end <= start) return setError("The offer must end after it starts.");
    setBusy(true);
    setError(null);
    try {
      const d = await api.store.offerDonation({ item_id: Number(itemId), quantity, offer_start: toIso(todayAt(start)), offer_end: toIso(todayAt(end)) });
      onOffered(d);
      toast.show("Offer sent to charities");
      setQuantity(1);
      setItemId("");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={() => !busy && onClose()} title="Offer a donation">
      {error && <ErrorMessage message={error} />}
      {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
      <p style={{ fontWeight: 700, margin: "0 0 var(--sp-2)" }}>Which item?</p>
      {items.loading ? (
        <Skeleton height={120} radius={24} />
      ) : (
        <div className={styles.pick}>
          {items.data?.items.map((i) => (
            <button key={i.id} type="button" className={styles.pickBtn} aria-pressed={itemId === String(i.id)} onClick={() => setItemId(String(i.id))}>
              <span className={styles.pickPhoto}><ItemPhoto image={photoFor(i.name, i.category, i.id)} /></span>
              <span className={styles.pickName}>{i.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className={styles.qtyRow} style={{ marginTop: "var(--sp-5)" }}>
        <span style={{ fontWeight: 700 }}>How many?</span>
        <Stepper value={quantity} onChange={setQuantity} min={1} max={200} label="Quantity" />
      </div>
      <p style={{ fontWeight: 700, margin: 0 }}>Charity pickup time</p>
      <div className={styles.chips}>
        {WINDOWS.map((w) => (
          <Button key={w.start} size="sm" variant={start === w.start && end === w.end ? "primary" : "secondary"} onClick={() => { setStart(w.start); setEnd(w.end); }}>
            {w.start} to {w.end}
          </Button>
        ))}
      </div>
      <div className={styles.pair}>
        <div className="field">
          <label htmlFor="d-start">From</label>
          <input id="d-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="d-end">Until</label>
          <input id="d-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      <Button block onClick={submit} disabled={busy}>{busy ? "Sending…" : "Offer to charities"}</Button>
    </BottomSheet>
  );
}

export default function StoreDonations() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(() => api.store.donations({}));
  const [offering, setOffering] = useState(false);
  const [asking, setAsking] = useState<Donation | null>(null);
  const [busy, setBusy] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  async function cancel() {
    if (!asking) return;
    setBusy(true);
    setRowError(null);
    try {
      const updated = await api.store.cancelDonation(asking.id);
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === updated.id ? updated : x)) } : d));
      toast.show("Offer cancelled");
      setAsking(null);
    } catch (e) {
      setRowError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function added(d: Donation) {
    setData((cur) => ({ items: [d, ...(cur?.items ?? [])], total: (cur?.total ?? 0) + 1 }));
  }

  return (
    <StorePage
      title="Donations"
      subtitle="Offer unsold food to charities."
      actions={<Button size="sm" onClick={() => setOffering(true)}>Offer a donation</Button>}
    >
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div className={styles.cards}>
          <Skeleton height={140} radius={24} />
          <Skeleton height={140} radius={24} />
        </div>
      ) : !data?.items.length ? (
        <EmptyState title="No donations yet" action={<Button onClick={() => setOffering(true)}>Offer a donation</Button>}>
          Pick an item, a number and a time. Charities see it right away.
        </EmptyState>
      ) : (
        <ul className={`${styles.cards} stagger`}>
          {data.items.map((d, idx) => {
            const step = STEP_OF[d.status];
            return (
              <li key={`${d.id}-${idx}`} className={styles.offer}>
                <div className={styles.offerTop}>
                  <div className={styles.thumb}><ItemPhoto image={photoFor(d.item_name, "other", d.item_id)} /></div>
                  <div style={{ minWidth: 0 }}>
                    <p className={styles.listingTitle}>{d.quantity} × {d.item_name} <StatusChip status={d.status} /></p>
                    <p className={styles.meta}>
                      {formatDate(d.offer_start)}, {formatWindow(d.offer_start, d.offer_end)}
                      {d.charity_name ? ` · Accepted by ${d.charity_name}` : ""}
                      {d.pickup_at ? ` · Pickup at ${formatTime(d.pickup_at)}` : ""}
                    </p>
                  </div>
                </div>
                {step !== undefined && <StepHeader steps={PROGRESS} current={step} />}
                {d.status === "offered" && (
                  <div style={{ marginTop: "var(--sp-2)" }}>
                    <Button size="sm" variant="ghost" onClick={() => { setRowError(null); setAsking(d); }}>Cancel offer</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <OfferSheet open={offering} onClose={() => setOffering(false)} onOffered={added} />

      <BottomSheet open={!!asking} onClose={() => !busy && setAsking(null)} title="Cancel this offer?">
        {asking && (
          <>
            <p className={styles.sheetText}>Charities will no longer see {asking.quantity} × {asking.item_name}.</p>
            {rowError && <ErrorMessage message={rowError} />}
            <div className={styles.sheetActions}>
              <Button variant="danger" onClick={cancel} disabled={busy}>{busy ? "Cancelling…" : "Yes, cancel offer"}</Button>
              <Button variant="secondary" onClick={() => setAsking(null)} disabled={busy}>Keep it</Button>
            </div>
          </>
        )}
      </BottomSheet>
    </StorePage>
  );
}
