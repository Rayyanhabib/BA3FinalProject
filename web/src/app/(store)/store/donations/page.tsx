"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatTime, formatWindow } from "@/lib/format";
import { Button, Drawer, EmptyState, ErrorMessage, Skeleton, Stepper, StatusChip, useToast } from "@/components/ui";
import { ItemPhoto } from "../_components/ItemPhoto";
import { photoFor } from "../_components/pickPhoto";
import { StorePage } from "../_components/StorePage";
import { clock, toIso, todayAt, useLoad } from "../_components/useLoad";
import { useQueryParam } from "../_components/useQueryParam";
import styles from "../_components/store.module.css";
import type { Donation } from "@/lib/types";

const WINDOWS = [
  { start: "18:00", end: "19:30" },
  { start: "18:30", end: "20:00" },
  { start: "19:00", end: "20:30" },
];

function OfferSheet({ open, onClose, onOffered }: { open: boolean; onClose: () => void; onOffered: (d: Donation) => void }) {
  const toast = useToast();
  const items = useLoad(() => api.store.items({}));
  const [itemId, setItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [start, setStart] = useState("18:00");
  const [end, setEnd] = useState("19:30");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!itemId) return setError("Pick the item you want to offer.");
    if (!start || !end || end <= start) return setError("The offer must end after it starts.");
    setBusy(true);
    setError(null);
    try {
      const d = await api.store.offerDonation({ item_id: Number(itemId), quantity, offer_start: toIso(todayAt(start)), offer_end: toIso(todayAt(end)) });
      onOffered(d);
      toast.show("Offer sent to community partners");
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
    <Drawer open={open} onClose={() => !busy && onClose()} title="Offer a donation" footer={<div className={styles.footerRow} data-role="store"><Button onClick={submit} disabled={busy}>{busy ? "Sending…" : "Offer to charities"}</Button></div>}>
      <div data-role="store">
      {error && <ErrorMessage message={error} />}
      {items.error && <ErrorMessage message={items.error} onRetry={items.reload} />}
      <p style={{ fontWeight: 700, margin: "0 0 var(--sp-2)" }}>Which item?</p>
      {items.loading ? (
        <Skeleton height={120} radius={22} />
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
      <p style={{ fontWeight: 700, margin: 0 }}>Pickup time</p>
      <div className={styles.chips}>
        {WINDOWS.map((w) => (
          <Button key={w.start} size="sm" variant={start === w.start && end === w.end ? "primary" : "secondary"} onClick={() => { setStart(w.start); setEnd(w.end); }}>
            {clock(w.start)} to {clock(w.end)}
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
    </div>
    </Drawer>
  );
}

export default function StoreDonations() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad(() => api.store.donations({}));
  const detail = useQueryParam("donation");
  const offer = useQueryParam("offer");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const open = detail.value ? items.find((d) => String(d.id) === detail.value) : undefined;

  async function cancel(d: Donation) {
    setBusy(true);
    setRowError(null);
    try {
      const updated = await api.store.cancelDonation(d.id);
      // Sample mode answers with a fixed donation, so keep this one and change its status.
      const next: Donation = { ...d, ...updated, id: d.id, item_name: d.item_name, quantity: d.quantity, status: "cancelled" };
      setData((cur) => (cur ? { ...cur, items: cur.items.map((x) => (x.id === d.id ? next : x)) } : cur));
      toast.show("Offer cancelled");
      setAsking(false);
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
      actions={<Button size="sm" onClick={() => offer.open("1")}>Offer a donation</Button>}
    >
      {error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : loading ? (
        <div className={styles.rows}>
          <Skeleton height={96} radius={22} />
          <Skeleton height={96} radius={22} />
        </div>
      ) : !items.length ? (
        <EmptyState title="No donations yet" />
      ) : (
        <ul className={`${styles.rows} ${styles.rowsDon}`}>
          {items.map((d, idx) => (
            <li
              key={`${d.id}-${idx}`}
              className={`${styles.row} ${styles.don}`}
              role="button"
              tabIndex={0}
              onClick={() => detail.open(d.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  detail.open(d.id);
                }
              }}
            >
              <div className={styles.donHead}><StatusChip status={d.status} /></div>
              <div className={styles.donBody}>
                <div className={styles.thumb}><ItemPhoto image={photoFor(d.item_name, "other", d.item_id)} /></div>
                <div className={styles.donText}>
                  <p className={styles.rowName} title={`${d.quantity} × ${d.item_name}`}>{d.quantity} × {d.item_name}</p>
                  <p className={styles.meta} title={`${formatDate(d.offer_start)}, ${formatWindow(d.offer_start, d.offer_end)}`}>
                    {formatDate(d.offer_start)}, {formatWindow(d.offer_start, d.offer_end)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <OfferSheet open={offer.value !== null} onClose={offer.close} onOffered={added} />

      {open && (
        <Drawer
          open
          onClose={() => { if (!busy) { setAsking(false); detail.close(); } }}
          title={open.item_name}
          width="480px"
          footer={
            open.status === "offered" ? (
              <div className={styles.footerRow} data-role="store">
                {asking ? (
                  <>
                    <Button size="sm" variant="danger" onClick={() => cancel(open)} disabled={busy}>{busy ? "Cancelling…" : "Yes, cancel"}</Button>
                    <Button size="sm" variant="secondary" onClick={() => setAsking(false)} disabled={busy}>Keep it</Button>
                  </>
                ) : (
                  <Button size="sm" variant="danger" onClick={() => { setRowError(null); setAsking(true); }}>Cancel offer</Button>
                )}
              </div>
            ) : undefined
          }
        >
          <div className={styles.panel} data-role="store">
            {rowError && <ErrorMessage message={rowError} />}
            <div className={styles.thumb} style={{ maxWidth: 160 }}><ItemPhoto image={photoFor(open.item_name, "other", open.item_id)} describe /></div>
            <div className={styles.panelTop}>
              <strong>{open.quantity} × {open.item_name}</strong>
              <StatusChip status={open.status} />
            </div>
            <dl className={styles.facts}>
              <div><dt>Offered</dt><dd>{formatDate(open.offer_start)}, {formatWindow(open.offer_start, open.offer_end)}</dd></div>
              {open.charity_name && <div><dt>Accepted by</dt><dd>{open.charity_name}</dd></div>}
              {open.pickup_at && <div><dt>Pickup</dt><dd>{formatTime(open.pickup_at)}</dd></div>}
            </dl>
            {asking && <p>Charities will no longer see {open.quantity} × {open.item_name}.</p>}
          </div>
        </Drawer>
      )}
    </StorePage>
  );
}
