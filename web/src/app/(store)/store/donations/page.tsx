"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { Button, Card, EmptyState, ErrorMessage, StatusChip } from "@/components/ui";
import { StorePage } from "../_components/StoreNav";
import { toIso, todayAt, useLoad } from "../_components/useLoad";
import styles from "../_components/store.module.css";
import type { Donation } from "@/lib/types";

function OfferForm({ onOffered }: { onOffered: (d: Donation) => void }) {
  const items = useLoad(() => api.store.items({}));
  const [itemId, setItemId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [start, setStart] = useState(todayAt("21:00"));
  const [end, setEnd] = useState(todayAt("22:30"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = Number(quantity);
    if (!itemId) return setError("Pick the item you want to offer.");
    if (!Number.isInteger(q) || q < 1) return setError("Quantity must be a whole number, 1 or more.");
    if (!start || !end || end <= start) return setError("The offer must end after it starts.");
    setBusy(true);
    setError(null);
    try {
      onOffered(await api.store.offerDonation({ item_id: Number(itemId), quantity: q, offer_start: toIso(start), offer_end: toIso(end) }));
      setQuantity("1");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Offer unsold items to charities">
      <form onSubmit={submit} noValidate>
        {error && <ErrorMessage message={error} />}
        {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
        <div className="field">
          <label htmlFor="d-item">Item</label>
          <select id="d-item" value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">{items.loading ? "Loading items…" : "Choose an item"}</option>
            {items.data?.items.map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </select>
        </div>
        <div className={styles.cols}>
          <div className="field">
            <label htmlFor="d-qty">Quantity</label>
            <input id="d-qty" type="number" inputMode="numeric" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div />
          <div className="field">
            <label htmlFor="d-start">Charity pickup from</label>
            <input id="d-start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="d-end">Charity pickup until</label>
            <input id="d-end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Offer to charities"}</Button>
      </form>
    </Card>
  );
}

export default function StoreDonations() {
  const { data, error, loading, reload, setData } = useLoad(() => api.store.donations({}));
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  async function cancel(id: number) {
    setBusyId(id);
    setRowError(null);
    try {
      const updated = await api.store.cancelDonation(id);
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === id ? updated : x)) } : d));
    } catch (e) {
      setRowError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  function added(d: Donation) {
    setData((cur) => ({ items: [d, ...(cur?.items ?? [])], total: (cur?.total ?? 0) + 1 }));
  }

  return (
    <StorePage title="Donations" intro="Offer food that did not sell to charities instead of throwing it away. Demo data.">
      <div className={styles.stack}>
        <OfferForm onOffered={added} />
        <Card title="Your offers">
          {rowError && <ErrorMessage message={rowError} />}
          {error ? (
            <ErrorMessage message={error} onRetry={reload} />
          ) : loading ? (
            <p className="muted">Loading donations…</p>
          ) : !data?.items.length ? (
            <EmptyState title="No donations yet">Offered items show here with their status: offered, accepted, then picked up.</EmptyState>
          ) : (
            <ul className={styles.rows}>
              {data.items.map((d) => (
                <li key={d.id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <p className={styles.rowTitle}>
                      {d.quantity} × {d.item_name} <StatusChip status={d.status} />
                    </p>
                    <p className={styles.meta}>
                      Offered for {formatDate(d.offer_start)}, {formatWindow(d.offer_start, d.offer_end)}
                      {d.charity_name ? ` · Accepted by ${d.charity_name}` : ""}
                      {d.pickup_at ? ` · Pickup at ${formatTime(d.pickup_at)}` : ""}
                    </p>
                  </div>
                  {d.status === "offered" && (
                    <Button variant="secondary" disabled={busyId === d.id} onClick={() => cancel(d.id)}>
                      Cancel offer
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </StorePage>
  );
}
