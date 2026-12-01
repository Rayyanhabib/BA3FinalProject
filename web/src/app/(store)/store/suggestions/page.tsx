"use client";

import { useCallback, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { BottomSheet, Button, EmptyState, ErrorMessage, ListingCard, Skeleton, Stepper, StatusChip, SuccessCheck, useToast } from "@/components/ui";
import { centsToDollars, dollarsToCents, formatMoney, formatTime } from "@/lib/format";
import { altFor } from "@/lib/images";
import type { Suggestion } from "@/lib/types";
import { toIso } from "../_components/useLoad";
import { ConnectedOnly } from "../forecast/_shared/Connected";
import { itemPhoto } from "../forecast/_shared/helpers";
import { useAsync } from "../forecast/_shared/useAsync";
import styles from "./suggestions.module.css";

function withTime(iso: string, hhmm: string): string {
  return toIso(`${iso.slice(0, 10)}T${hhmm}`);
}

type Override = { quantity: number; price_vnd: number; pickup_end: string };

function EditSheet({ s, busy, onClose, onSave }: { s: Suggestion; busy: boolean; onClose: () => void; onSave: (o: Override) => void }) {
  const [qty, setQty] = useState(s.quantity);
  const [price, setPrice] = useState(String(centsToDollars(s.price_vnd)));
  const [end, setEnd] = useState(formatTime(s.pickup_end));
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = dollarsToCents(Number(price));
    if (!Number.isInteger(qty) || qty < 1) return setError("Choose at least 1 item.");
    if (!Number.isFinite(p) || p < 0 || p > s.regular_price_vnd) return setError(`The price must be between $0.00 and the regular price, ${formatMoney(s.regular_price_vnd)}.`);
    if (!/^\d{2}:\d{2}$/.test(end)) return setError("Choose the time pickup ends.");
    onSave({ quantity: qty, price_vnd: p, pickup_end: withTime(s.pickup_end, end) });
  }

  return (
    <BottomSheet open onClose={onClose} title={`Edit ${s.item_name}`}>
      <form className={styles.sheetForm} onSubmit={submit} noValidate data-role="store">
        <div className="field">
          <div className={styles.stepRow}>
            <span style={{ fontWeight: 700 }}>How many to list</span>
            <Stepper value={qty} onChange={setQty} min={1} max={999} label="Quantity" />
          </div>
        </div>
        <div className="field">
          <label htmlFor={`p-${s.id}`}>Price ($)</label>
          <input id={`p-${s.id}`} type="number" inputMode="decimal" min={0} max={centsToDollars(s.regular_price_vnd)} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} />
          <p className={styles.hint}>Regular price {formatMoney(s.regular_price_vnd)}.</p>
        </div>
        <div className="field">
          <label htmlFor={`e-${s.id}`}>Pickup ends at</label>
          <input id={`e-${s.id}`} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        {error && <ErrorMessage message={error} />}
        <div className={styles.sheetActions}>
          <Button type="submit" block disabled={busy}>{busy ? "Saving..." : "Approve with changes"}</Button>
          <Button variant="ghost" block onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </BottomSheet>
  );
}

function SuggestionCard({ s, onDone }: { s: Suggestion; onDone: (s: Suggestion) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const photo = itemPhoto(s.item_name, s.item_id);
  const discounted = s.regular_price_vnd > s.price_vnd;

  async function approve(override?: Override) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.suggestions.approve(s.id, override);
      setEditing(false);
      toast.show(`${s.item_name} is now listed.`, { tone: "success" });
      onDone({ ...s, ...(override ?? {}), status: res.suggestion_status });
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  async function skip() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.suggestions.skip(s.id);
      toast.show(`Skipped ${s.item_name}.`, { tone: "success" });
      onDone({ ...s, status: res.status });
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  const close = useCallback(() => setEditing(false), []);

  return (
    <li className={styles.item}>
      <ListingCard
        photo={photo.path}
        photoAlt={altFor(photo)}
        name={s.item_name}
        shop={`Until ${formatTime(s.pickup_end)}`}
        meta={`${s.quantity} to list`}
        price={formatMoney(s.price_vnd)}
        comparePrice={discounted ? formatMoney(s.regular_price_vnd) : undefined}
        discountLabel={discounted ? `-${Math.round((1 - s.price_vnd / s.regular_price_vnd) * 100)}%` : undefined}
      />
      {s.reason && <p className={styles.why}>{s.reason}</p>}
      {error && <ErrorMessage message={error} />}
      <div className={styles.actions}>
        <Button size="sm" disabled={busy} onClick={() => approve()}>Approve</Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => setEditing(true)}>Edit</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={skip}>Skip</Button>
      </div>
      {editing && <EditSheet s={s} busy={busy} onClose={close} onSave={(o) => approve(o)} />}
    </li>
  );
}

function Suggestions() {
  const { data, error, loading, reload } = useAsync(() => api.suggestions.list(), []);
  const [done, setDone] = useState<Suggestion[]>([]);

  const handled = useCallback((next: Suggestion) => {
    setDone((d) => [next, ...d.filter((x) => x.id !== next.id)]);
  }, []);

  if (error && !data) return <ErrorMessage message={error} onRetry={reload} />;
  if (loading && !data) {
    return (
      <div role="status" aria-label="Loading suggestions">
        <Skeleton height={300} radius={22} />
      </div>
    );
  }
  if (!data) return null;

  const doneIds = new Set(done.map((d) => d.id));
  const open = data.items.filter((s) => s.status === "open" && !doneIds.has(s.id));
  const earlier = [...done, ...data.items.filter((s) => s.status !== "open" && !doneIds.has(s.id))];

  if (data.items.length === 0) {
    return <EmptyState title="No suggestions right now" />;
  }

  return (
    <div className={styles.page}>
      {open.length > 0 ? (
        <ul className={styles.list}>
          {open.map((s) => (
            <SuggestionCard key={s.id} s={s} onDone={handled} />
          ))}
        </ul>
      ) : (
        <div className={styles.allDone}>
          <SuccessCheck />
          <h2>All done for today</h2>
          <Button href="/store/listings" variant="secondary">My listings</Button>
        </div>
      )}

      {earlier.length > 0 && (
        <section aria-labelledby="sg-done">
          <h2 id="sg-done" style={{ fontSize: "1.125rem" }}>Already handled</h2>
          <ul className={styles.doneList}>
            {earlier.map((s) => (
              <li key={s.id}>
                <b>{s.item_name}</b>
                <StatusChip status={s.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function SuggestionsPage() {
  return (
    <ConnectedOnly title="Suggestions">
      {() => <Suggestions />}
    </ConnectedOnly>
  );
}
