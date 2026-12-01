"use client";

import { useCallback, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { BottomSheet, Button, Card, EmptyState, ErrorMessage, Price, Skeleton, Stepper, StatusChip, SuccessCheck, useToast } from "@/components/ui";
import { formatTime, formatVnd, formatWindow } from "@/lib/format";
import type { Suggestion } from "@/lib/types";
import { toIso } from "../_components/useLoad";
import { ConnectedOnly } from "../forecast/_shared/Connected";
import { itemPhoto } from "../forecast/_shared/helpers";
import { useAsync } from "../forecast/_shared/useAsync";
import styles from "./suggestions.module.css";

const EXIT_MS = 280;

function withTime(iso: string, hhmm: string): string {
  return toIso(`${iso.slice(0, 10)}T${hhmm}`);
}

type Override = { quantity: number; price_vnd: number; pickup_end: string };

function EditSheet({ s, busy, onClose, onSave }: { s: Suggestion; busy: boolean; onClose: () => void; onSave: (o: Override) => void }) {
  const [qty, setQty] = useState(s.quantity);
  const [price, setPrice] = useState(String(s.price_vnd));
  const [end, setEnd] = useState(formatTime(s.pickup_end));
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = Number(price);
    if (!Number.isInteger(qty) || qty < 1) return setError("Choose at least 1 item.");
    if (!Number.isFinite(p) || p < 0 || p > s.regular_price_vnd) return setError(`The price must be between 0 and the regular price, ${formatVnd(s.regular_price_vnd)}.`);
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
          <p className={styles.hint}>The forecast suggested {s.quantity}.</p>
        </div>
        <div className="field">
          <label htmlFor={`p-${s.id}`}>Price (VND)</label>
          <input id={`p-${s.id}`} type="number" inputMode="numeric" min={0} max={s.regular_price_vnd} step={500} value={price} onChange={(e) => setPrice(e.target.value)} />
          <p className={styles.hint}>Regular price {formatVnd(s.regular_price_vnd)}.</p>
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

function SuggestionCard({ s, index, total, onDone }: { s: Suggestion; index: number; total: number; onDone: (s: Suggestion) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState<"approve" | "skip" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const photo = itemPhoto(s.item_name, s.item_id);

  function finish(next: Suggestion, message: string, kind: "approve" | "skip") {
    setEditing(false);
    setLeaving(kind);
    toast.show(message, { tone: "success" });
    window.setTimeout(() => onDone(next), EXIT_MS);
  }

  async function approve(override?: Override) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.suggestions.approve(s.id, override);
      finish({ ...s, ...(override ?? {}), status: res.suggestion_status }, `${s.item_name} is now listed for shoppers.`, "approve");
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
      finish({ ...s, status: res.status }, `Skipped ${s.item_name}. Nothing was listed.`, "skip");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  const close = useCallback(() => setEditing(false), []);

  return (
    <li>
      <article
        className={`${styles.card} ${leaving === "approve" ? styles.exitApprove : leaving === "skip" ? styles.exitSkip : ""} enter`}
        aria-label={s.item_name}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.photo} src={photo.path} alt="" loading="lazy" />
        <div className={styles.body}>
          <div className={styles.top}>
            <h3>{s.item_name}</h3>
            <span className={styles.count}>{index + 1} of {total}</span>
          </div>
          <div className={styles.offer}>
            <span className={styles.qty}>{s.quantity}</span>
            <span className={styles.qtyLabel}>to list</span>
            <Price price={s.price_vnd} regular={s.regular_price_vnd} />
          </div>
          <dl className={styles.facts}>
            <div><dt>Pickup</dt><dd>{formatWindow(s.pickup_start, s.pickup_end)}</dd></div>
          </dl>
          <p className={styles.why}>{s.reason}</p>
        </div>
        {error && <div className={styles.err}><ErrorMessage message={error} /></div>}
        <div className={styles.body} style={{ paddingTop: 0 }}>
          <div className={styles.actions}>
            <Button className={styles.approve} disabled={busy} onClick={() => approve()}>Approve</Button>
            <Button variant="secondary" disabled={busy} onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="ghost" disabled={busy} onClick={skip}>Skip</Button>
          </div>
        </div>
      </article>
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
      <div role="status" aria-label="Loading suggestions" style={{ display: "grid", gap: 16 }}>
        <Skeleton height={56} radius={16} />
        <Skeleton height={340} radius={24} />
      </div>
    );
  }
  if (!data) return null;

  const doneIds = new Set(done.map((d) => d.id));
  const open = data.items.filter((s) => s.status === "open" && !doneIds.has(s.id));
  const earlier = [...done, ...data.items.filter((s) => s.status !== "open" && !doneIds.has(s.id))];
  const total = data.items.length;
  const finished = total - open.length;

  if (total === 0) {
    return (
      <EmptyState title="No suggestions right now">
        Suggestions appear when the forecast expects leftovers. Nothing is listed until you approve it.
      </EmptyState>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--sp-5)" }}>
      <Card tone="soft">
        <div style={{ display: "grid", gap: "var(--sp-3)" }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: "1.125rem" }}>
            {open.length > 0
              ? `${open.length} ${open.length === 1 ? "idea" : "ideas"} to sell leftovers before they go to waste`
              : "You have gone through every suggestion"}
          </p>
          <div className={styles.progress}>
            <div className={styles.bar} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={finished} aria-label="Suggestions reviewed">
              <span style={{ width: `${(finished / total) * 100}%` }} />
            </div>
            <span className={styles.count}>{finished} of {total}</span>
          </div>
          <p style={{ margin: 0 }}>
            Built from the items the forecast expects to be left over at closing. Nothing goes live until you approve it.
            Quantities and prices are sample numbers in this build.
          </p>
        </div>
      </Card>

      {open.length > 0 ? (
        <ul className={`${styles.list} stagger`}>
          {open.map((s, i) => (
            <SuggestionCard key={s.id} s={s} index={finished + i} total={total} onDone={handled} />
          ))}
        </ul>
      ) : (
        <div className={styles.allDone}>
          <SuccessCheck />
          <h2>All done for today</h2>
          <p>Approved items are now visible to shoppers. Check them under Listings.</p>
          <Button href="/store/listings" variant="secondary">See my listings</Button>
        </div>
      )}

      {earlier.length > 0 && (
        <section aria-labelledby="sg-done">
          <h2 id="sg-done" style={{ fontSize: "1.0625rem" }}>Already handled</h2>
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
    <ConnectedOnly title="Suggestions" subtitle="Turn expected leftovers into discounted listings in one tap.">
      {() => <Suggestions />}
    </ConnectedOnly>
  );
}
